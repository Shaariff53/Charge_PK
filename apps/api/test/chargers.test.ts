import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CreateChargerBody, HostChargerDto, LatLng } from '@charge-pk/shared';
import { addDays, todayInPakistan } from '../src/modules/chargers/location';
import { bearer, createTestContext, login, type TestContext } from './helpers';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestContext();
});
afterAll(async () => ctx.close());
beforeEach(async () => {
  await ctx.redis.flushdb();
});

type Who = { token: string; userId: string; docs?: { cnicFront: string; cnicBack: string; utilityBill: string } };

/** A tiny file that passes the JPEG content check. */
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);

async function upload(token: string, purpose: string): Promise<string> {
  const res = await ctx.app.inject({ method: 'POST', url: `/v1/files?purpose=${purpose}`, headers: { ...bearer(token), 'content-type': 'image/jpeg' }, payload: JPEG });
  if (res.statusCode !== 201) throw new Error(`upload failed: ${res.statusCode} ${res.body}`);
  return res.json().id;
}

async function makeUser(name = 'Test Host', host = true): Promise<Who> {
  const s = await login(ctx);
  const h = bearer(s.accessToken);
  await ctx.app.inject({ method: 'PATCH', url: '/v1/me', headers: h, payload: { name } });
  if (!host) return { token: s.accessToken, userId: s.user.id };
  await ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: h, payload: { roles: ['driver', 'host'], activeRole: 'host' } });
  const docs = { cnicFront: await upload(s.accessToken, 'kyc_document'), cnicBack: await upload(s.accessToken, 'kyc_document'), utilityBill: await upload(s.accessToken, 'kyc_document') };
  return { token: s.accessToken, userId: s.user.id, docs };
}

async function makeStaff(): Promise<Who> {
  const staff = await makeUser('Staff Reviewer', false);
  await ctx.owner.query(`update users set staff_role = 'reviewer' where id = $1`, [staff.userId]);
  return staff;
}

/** A random point in central Punjab, away from the other tests' points. */
function somewhere(): LatLng {
  return { lat: 30 + randomInt(0, 100_000) / 100_000, lng: 72 + randomInt(0, 100_000) / 100_000 };
}

function listing(overrides: Partial<CreateChargerBody> = {}): Omit<CreateChargerBody, 'documents'> {
  const day = { enabled: true, start: '08:00', end: '22:00' };
  return {
    name: 'Test Solar Bay',
    description: 'Shaded driveway bay with a wallbox, near the main boulevard.',
    // Tests place chargers anywhere in Pakistan; the M-2 corridor has no city boundary.
    city: 'M-2 Corridor',
    area: 'DHA Phase 5',
    street: 'Sector C, Street 14',
    houseNo: '27',
    location: somewhere(),
    accessType: 'restricted',
    isGatedCommunity: true,
    brand: 'Zaptec',
    model: 'Go',
    hardwareType: 'wallbox',
    currentType: 'AC',
    connectors: ['type2'],
    powerKw: 22,
    phase: 'three',
    cableTethered: true,
    ocppSmart: false,
    isSolar: true,
    solarCapacityKw: 10,
    hasBackupPower: false,
    safety: { earthingConfirmed: true, breakerConfirmed: true, safetyAcknowledged: true, electricianInstalled: true },
    parkingType: 'driveway',
    accessInstructions: 'Gate code 4421, bay on the left.',
    pricing: { energyPerKwhPaisa: 6500, parkingPerHourPaisa: 15000, overstayPerHourPaisa: 15000, minBookingMinutes: 60 },
    schedule: { monday: day, tuesday: day, wednesday: day, thursday: day, friday: day, saturday: day, sunday: day },
    instantBook: false,
    bufferMinutes: 15,
    amenities: ['chai'],
    houseRules: ['Move your car when the booking ends.'],
    ...overrides,
  };
}

/** Submits a listing, adding the host's uploaded documents unless the test sets its own. */
const create = (who: Who, body: object) =>
  ctx.app.inject({ method: 'POST', url: '/v1/host/chargers', headers: bearer(who.token), payload: 'documents' in body || !who.docs ? body : { ...body, documents: who.docs } });
const patch = (who: Who, id: string, body: unknown) => ctx.app.inject({ method: 'PATCH', url: `/v1/host/chargers/${id}`, headers: bearer(who.token), payload: body as object });
const review = (who: Who, id: string, body: object) => ctx.app.inject({ method: 'POST', url: `/v1/admin/chargers/${id}/review`, headers: bearer(who.token), payload: body });
const search = (who: Who, query: Record<string, string | number | boolean>) =>
  ctx.app.inject({ method: 'GET', url: '/v1/chargers', headers: bearer(who.token), query: Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])) });
const detail = (who: Who, id: string) => ctx.app.inject({ method: 'GET', url: `/v1/chargers/${id}`, headers: bearer(who.token) });

async function createListing(who: Who, overrides: Partial<CreateChargerBody> = {}): Promise<HostChargerDto> {
  const res = await create(who, listing(overrides));
  if (res.statusCode !== 201) throw new Error(`create failed: ${res.statusCode} ${res.body}`);
  return res.json();
}

async function liveListing(host: Who, staff: Who, overrides: Partial<CreateChargerBody> = {}): Promise<HostChargerDto> {
  const c = await createListing(host, overrides);
  const res = await review(staff, c.id, { decision: 'approve' });
  if (res.statusCode !== 200) throw new Error(`approve failed: ${res.statusCode} ${res.body}`);
  return res.json();
}

function metres(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

describe('creating a listing', () => {
  it('needs hosting turned on and a name on the profile', async () => {
    const driver = await makeUser('Driver Only', false);
    expect((await create(driver, listing())).json().error.code).toBe('host_role_required');
    // Checked before the body, so a non-host learns nothing about the listing format.
    expect((await create(driver, { name: 'x' })).json().error.code).toBe('host_role_required');

    const s = await login(ctx);
    await ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: bearer(s.accessToken), payload: { roles: ['driver', 'host'], activeRole: 'host' } });
    expect((await create({ token: s.accessToken, userId: s.user.id }, listing())).json().error.code).toBe('profile_incomplete');
  });

  it('submits a complete listing for review and shows the owner everything', async () => {
    const host = await makeUser();
    const body = listing();
    const res = await create(host, body);
    expect(res.statusCode).toBe(201);
    const c: HostChargerDto = res.json();
    expect(c).toMatchObject({ status: 'submitted', name: body.name, street: body.street, houseNo: body.houseNo, accessInstructions: body.accessInstructions, paused: false, available: true });
    expect(c.location).toEqual(body.location);
    expect(c.host.displayName).toBe('Test H.');
    expect(c.submittedAt).not.toBeNull();
    // The public point is 150 to 350 m from the charger.
    const off = metres(c.location, c.approxLocation);
    expect(off).toBeGreaterThanOrEqual(140);
    expect(off).toBeLessThanOrEqual(360);
  });

  it.each([
    ['an unknown field (trying to self-approve)', { status: 'approved' }],
    ['a location outside Pakistan', { location: { lat: 51.5, lng: -0.12 } }],
    ['an unconfirmed safety check', { safety: { earthingConfirmed: false, breakerConfirmed: true, safetyAcknowledged: true, electricianInstalled: true } }],
    ['AC power above 22 kW', { powerKw: 50 }],
    ['a DC fast charger that supplies AC', { hardwareType: 'dc_fast', powerKw: 50 }],
    ['single-phase above 7.4 kW', { phase: 'single', powerKw: 11 }],
    ['a connector listed twice', { connectors: ['type2', 'type2'] }],
    ['an energy price below Rs 20', { pricing: { energyPerKwhPaisa: 500, parkingPerHourPaisa: 15000, overstayPerHourPaisa: 0, minBookingMinutes: 60 } }],
    ['a price in rupees with decimals', { pricing: { energyPerKwhPaisa: 65.5, parkingPerHourPaisa: 15000, overstayPerHourPaisa: 0, minBookingMinutes: 60 } }],
    ['solar capacity without solar', { isSolar: false, solarCapacityKw: 5 }],
    ['a schedule closed every day', { schedule: Object.fromEntries(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [d, { enabled: false, start: '08:00', end: '22:00' }])) }],
    ['closing before opening', { schedule: { ...listing().schedule, monday: { enabled: true, start: '22:00', end: '08:00' } } }],
    ['a map location outside the chosen city', { city: 'Karachi', location: { lat: 31.52, lng: 74.35 } }],
  ])('refuses %s', async (_name, overrides) => {
    const host = await makeUser();
    const res = await create(host, { ...listing(), ...overrides });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('validation_failed');
  });

  it('limits how many new listings a host can submit in a day', async () => {
    const host = await makeUser();
    for (let i = 0; i < 5; i++) expect((await create(host, listing())).statusCode).toBe(201);
    const res = await create(host, listing());
    expect(res.statusCode).toBe(429);
  });
});

describe('what drivers can see', () => {
  it('shows a listing only after a reviewer approves it', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await createListing(host);
    expect((await detail(driver, c.id)).statusCode).toBe(404);
    expect((await search(driver, { lat: c.location.lat, lng: c.location.lng, radiusKm: 5 })).json().chargers.map((x: { id: string }) => x.id)).not.toContain(c.id);

    await review(staff, c.id, { decision: 'approve' });
    expect((await detail(driver, c.id)).statusCode).toBe(200);
    expect((await search(driver, { lat: c.location.lat, lng: c.location.lng, radiusKm: 5 })).json().chargers.map((x: { id: string }) => x.id)).toContain(c.id);
  });

  it('never gives drivers the address, exact location or access instructions', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await liveListing(host, staff, { street: 'Secret Street 99', houseNo: 'House 77-Z', accessInstructions: 'Gate code 987654' });
    const found = await search(driver, { lat: c.location.lat, lng: c.location.lng, radiusKm: 5 });
    const page = await detail(driver, c.id);
    for (const body of [found.body, page.body]) {
      expect(body).not.toContain('Secret Street 99');
      expect(body).not.toContain('House 77-Z');
      expect(body).not.toContain('987654');
      expect(body).not.toContain(String(c.location.lat));
      expect(body).not.toContain(String(c.location.lng));
    }
    const d = page.json();
    expect(d).not.toHaveProperty('street');
    expect(d).not.toHaveProperty('location');
    expect(d).not.toHaveProperty('status');
    // The same approximate point every time, so it cannot be averaged out.
    const again = (await detail(driver, c.id)).json();
    expect(again.approxLocation).toEqual(d.approxLocation);
  });

  it('finds nearby chargers, nearest first, within the radius', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const here = { lat: 28.2 + randomInt(0, 1000) / 10_000, lng: 64.2 + randomInt(0, 1000) / 10_000 };
    const near = await liveListing(host, staff, { name: 'Near', location: { lat: here.lat + 0.01, lng: here.lng } });
    const mid = await liveListing(host, staff, { name: 'Mid', location: { lat: here.lat + 0.05, lng: here.lng } });
    const far = await liveListing(host, staff, { name: 'Far', location: { lat: here.lat + 0.5, lng: here.lng } });
    const res = await search(driver, { lat: here.lat, lng: here.lng, radiusKm: 10 });
    expect(res.statusCode).toBe(200);
    const ids = res.json().chargers.map((x: { id: string }) => x.id);
    expect(ids).toEqual([near.id, mid.id]);
    expect(ids).not.toContain(far.id);
    const first = res.json().chargers[0];
    expect(first.distanceKm).toBeGreaterThan(0.5);
    expect(first.distanceKm).toBeLessThan(1.7);
  });

  it('applies the filters', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const here = { lat: 26.3 + randomInt(0, 1000) / 10_000, lng: 68.3 + randomInt(0, 1000) / 10_000 };
    const at = (dLat: number) => ({ lat: here.lat + dLat, lng: here.lng });
    const ac = await liveListing(host, staff, { name: 'Cheap AC', location: at(0.01), pricing: { energyPerKwhPaisa: 4000, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 0, minBookingMinutes: 60 } });
    const dc = await liveListing(host, staff, {
      name: 'Fast DC 100% Solar',
      location: at(0.02),
      hardwareType: 'dc_fast',
      currentType: 'DC',
      connectors: ['ccs2', 'chademo'],
      powerKw: 60,
      instantBook: true,
      pricing: { energyPerKwhPaisa: 9000, parkingPerHourPaisa: 20000, overstayPerHourPaisa: 20000, minBookingMinutes: 30 },
    });
    const grid = await liveListing(host, staff, { name: 'Grid only', location: at(0.03), isSolar: false, solarCapacityKw: null });
    await patch(host, grid.id, { paused: true });

    const ids = async (extra: Record<string, string | number | boolean>) =>
      (await search(driver, { lat: here.lat, lng: here.lng, radiusKm: 10, ...extra })).json().chargers.map((x: { id: string }) => x.id);
    expect(await ids({ connector: 'ccs2' })).toEqual([dc.id]);
    expect(await ids({ minPowerKw: 50 })).toEqual([dc.id]);
    expect(await ids({ maxEnergyPerKwhPaisa: 5000 })).toEqual([ac.id]);
    expect(await ids({ solar: true })).toEqual([ac.id, dc.id]);
    expect(await ids({ availableOnly: true })).toEqual([ac.id, dc.id]);
    expect(await ids({ instantBook: true })).toEqual([dc.id]);
    expect(await ids({ q: 'cheap' })).toEqual([ac.id]);
    // % and _ are matched literally, not as wildcards.
    expect(await ids({ q: '100%' })).toEqual([dc.id]);
    expect(await ids({ q: '%' })).toEqual([dc.id]);
    // A paused listing still shows, marked unavailable.
    const all = (await search(driver, { lat: here.lat, lng: here.lng, radiusKm: 10 })).json().chargers;
    expect(all.find((x: { id: string }) => x.id === grid.id).available).toBe(false);
  });

  it('pages through results', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const here = { lat: 25.1 + randomInt(0, 1000) / 10_000, lng: 62.3 + randomInt(0, 1000) / 10_000 };
    for (let i = 1; i <= 3; i++) await liveListing(host, staff, { location: { lat: here.lat + i * 0.01, lng: here.lng } });
    const p1 = (await search(driver, { lat: here.lat, lng: here.lng, radiusKm: 10, limit: 2 })).json();
    expect(p1.chargers).toHaveLength(2);
    expect(p1.nextOffset).toBe(2);
    const p2 = (await search(driver, { lat: here.lat, lng: here.lng, radiusKm: 10, limit: 2, offset: 2 })).json();
    expect(p2.chargers).toHaveLength(1);
    expect(p2.nextOffset).toBeNull();
  });

  it('needs a signed-in user and well-formed search parameters', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/chargers' })).statusCode).toBe(401);
    const driver = await makeUser('Driver', false);
    expect((await search(driver, { lat: 31.5 })).statusCode).toBe(400);
    expect((await search(driver, { limit: 500 })).statusCode).toBe(400);
    expect((await search(driver, { connector: 'tesla' })).statusCode).toBe(400);
  });

  it('hides every listing of a suspended account', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await liveListing(host, staff);
    await ctx.owner.query(`update users set status = 'suspended' where id = $1`, [host.userId]);
    expect((await detail(driver, c.id)).statusCode).toBe(404);
  });
});

describe("a host's own listings", () => {
  it("cannot be seen, edited or removed by anyone else", async () => {
    const [owner, other] = [await makeUser(), await makeUser('Other Host')];
    const c = await createListing(owner);
    const h = bearer(other.token);
    expect((await ctx.app.inject({ method: 'GET', url: `/v1/host/chargers/${c.id}`, headers: h })).statusCode).toBe(404);
    expect((await patch(other, c.id, { name: 'Mine now' })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'DELETE', url: `/v1/host/chargers/${c.id}`, headers: h })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'PUT', url: `/v1/host/chargers/${c.id}/blocked-dates/${todayInPakistan()}`, headers: h })).statusCode).toBe(404);
    const mine = (await ctx.app.inject({ method: 'GET', url: '/v1/host/chargers', headers: h })).json().chargers;
    expect(mine.map((x: { id: string }) => x.id)).not.toContain(c.id);
  });

  it('can change prices and hours on a live listing, but not where or what it is', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await liveListing(host, staff);
    const ok = await patch(host, c.id, { pricing: { ...c.pricing, energyPerKwhPaisa: 7000 }, instantBook: true, paused: true });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ status: 'approved', paused: true, available: false, instantBook: true });
    expect(ok.json().pricing.energyPerKwhPaisa).toBe(7000);

    const locked = await patch(host, c.id, { location: somewhere(), powerKw: 11 });
    expect(locked.statusCode).toBe(409);
    expect(locked.json().error.code).toBe('listing_locked');
    expect(locked.json().error.details.fields).toEqual(['location', 'powerKw']);
  });

  it('can move a listing still in review, which picks a new approximate point', async () => {
    const host = await makeUser();
    const c = await createListing(host);
    const to = somewhere();
    const res = await patch(host, c.id, { location: to });
    expect(res.statusCode).toBe(200);
    const moved: HostChargerDto = res.json();
    expect(moved.location).toEqual(to);
    expect(metres(to, moved.approxLocation)).toBeLessThanOrEqual(360);
  });

  it('checks an edit against the rest of the listing', async () => {
    const host = await makeUser();
    const c = await createListing(host); // AC, three-phase
    const res = await patch(host, c.id, { powerKw: 50 });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.details.fields[0].path).toBe('powerKw');
  });

  it('can close and reopen dates', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await liveListing(host, staff);
    const day = addDays(todayInPakistan(), 3);
    const url = `/v1/host/chargers/${c.id}/blocked-dates/${day}`;
    const h = bearer(host.token);
    expect((await ctx.app.inject({ method: 'PUT', url, headers: h })).json().blockedDates).toEqual([day]);
    expect((await ctx.app.inject({ method: 'PUT', url, headers: h })).json().blockedDates).toEqual([day]); // idempotent
    expect((await detail(driver, c.id)).json().blockedDates).toEqual([day]);
    expect((await ctx.app.inject({ method: 'DELETE', url, headers: h })).json().blockedDates).toEqual([]);
    const past = await ctx.app.inject({ method: 'PUT', url: `/v1/host/chargers/${c.id}/blocked-dates/${addDays(todayInPakistan(), -1)}`, headers: h });
    expect(past.statusCode).toBe(400);
    const tooFar = await ctx.app.inject({ method: 'PUT', url: `/v1/host/chargers/${c.id}/blocked-dates/${addDays(todayInPakistan(), 400)}`, headers: h });
    expect(tooFar.statusCode).toBe(400);
  });

  it('can archive a listing, which removes it everywhere', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await liveListing(host, staff);
    const h = bearer(host.token);
    expect((await ctx.app.inject({ method: 'DELETE', url: `/v1/host/chargers/${c.id}`, headers: h })).statusCode).toBe(204);
    expect((await detail(driver, c.id)).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/host/chargers', headers: h })).json().chargers).toHaveLength(0);
    expect((await ctx.app.inject({ method: 'DELETE', url: `/v1/host/chargers/${c.id}`, headers: h })).statusCode).toBe(404);
  });
});

describe('review by Charge.pk staff', () => {
  it('is invisible to everyone else', async () => {
    const host = await makeUser();
    const c = await createListing(host);
    const res = await review(host, c.id, { decision: 'approve' });
    expect(res.statusCode).toBe(404);
    expect((await review(host, c.id, { decision: 'nonsense' })).statusCode).toBe(404);
    expect((await ctx.app.inject({ method: 'GET', url: '/v1/admin/chargers', headers: bearer(host.token) })).statusCode).toBe(404);
  });

  it('shows reviewers the queue with the full address and the host contact', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await createListing(host);
    const queue = (await ctx.app.inject({ method: 'GET', url: '/v1/admin/chargers?status=submitted&limit=100', headers: bearer(staff.token) })).json();
    const item = queue.chargers.find((x: { id: string }) => x.id === c.id);
    expect(item).toMatchObject({ street: c.street, houseNo: c.houseNo, hostContact: { name: 'Test Host' } });
    expect(item.hostContact.phone).toMatch(/^\+923\d{9}$/);
  });

  it('can ask for changes; the host fixes them and resubmits', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await createListing(host);
    const asked = await review(staff, c.id, { decision: 'request_changes', message: 'Please fix the address.', notes: { houseNo: 'Add the full house number' } });
    expect(asked.json()).toMatchObject({ status: 'changes_requested', reviewMessage: 'Please fix the address.', reviewNotes: { houseNo: 'Add the full house number' } });

    expect((await patch(host, c.id, { houseNo: '27-A, Lane 3' })).statusCode).toBe(200);
    const resubmit = (id: string) => ctx.app.inject({ method: 'POST', url: `/v1/host/chargers/${id}/submit`, headers: bearer(host.token) });
    const res = await resubmit(c.id);
    expect(res.json()).toMatchObject({ status: 'submitted', houseNo: '27-A, Lane 3' });
    expect((await resubmit(c.id)).statusCode).toBe(409);
  });

  it('can reject; a rejected listing cannot be edited', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await createListing(host);
    expect((await review(staff, c.id, { decision: 'reject', message: 'Not a real charger.' })).json().status).toBe('rejected');
    expect((await patch(host, c.id, { description: 'It is real, I promise you.' })).json().error.code).toBe('listing_locked');
  });

  it('decides once, needs a reason to refuse, and never on their own listing', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await createListing(host);
    expect((await review(staff, c.id, { decision: 'reject' })).statusCode).toBe(400);
    expect((await review(staff, c.id, { decision: 'approve' })).statusCode).toBe(200);
    expect((await review(staff, c.id, { decision: 'approve' })).json().error.code).toBe('invalid_state');

    await ctx.app.inject({ method: 'PATCH', url: '/v1/me', headers: bearer(staff.token), payload: { name: 'Staff Reviewer' } });
    await ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: bearer(staff.token), payload: { roles: ['driver', 'host'], activeRole: 'host' } });
    const docs = { cnicFront: await upload(staff.token, 'kyc_document'), cnicBack: await upload(staff.token, 'kyc_document'), utilityBill: await upload(staff.token, 'kyc_document') };
    const own = await createListing({ ...staff, docs });
    expect((await review(staff, own.id, { decision: 'approve' })).json().error.code).toBe('conflict_of_interest');
  });

  it('can suspend a live listing and reinstate it', async () => {
    const [host, staff, driver] = [await makeUser(), await makeStaff(), await makeUser('Driver', false)];
    const c = await liveListing(host, staff);
    const h = bearer(staff.token);
    const suspended = await ctx.app.inject({ method: 'POST', url: `/v1/admin/chargers/${c.id}/suspend`, headers: h, payload: { reason: 'Safety report from a driver.' } });
    expect(suspended.json().status).toBe('suspended');
    expect((await detail(driver, c.id)).statusCode).toBe(404);
    expect((await patch(host, c.id, { paused: false })).json().error.code).toBe('listing_locked');
    const back = await ctx.app.inject({ method: 'POST', url: `/v1/admin/chargers/${c.id}/reinstate`, headers: h });
    expect(back.json().status).toBe('approved');
    expect((await detail(driver, c.id)).statusCode).toBe(200);
  });

  it('records every step in the audit log, without the address', async () => {
    const [host, staff] = [await makeUser(), await makeStaff()];
    const c = await createListing(host, { street: 'Audit Street 5' });
    await patch(host, c.id, { description: 'Updated description for the audit test.' });
    await review(staff, c.id, { decision: 'approve' });
    const { rows } = await ctx.owner.query(`select action, actor_type, metadata from audit_log where target_type = 'charger' and target_id = $1 order by id`, [c.id]);
    expect(rows.map((r) => r.action)).toEqual(['charger.created', 'charger.updated', 'charger.approved']);
    expect(rows[2].actor_type).toBe('admin');
    expect(JSON.stringify(rows)).not.toContain('Audit Street 5');
  });
});
