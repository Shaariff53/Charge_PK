import { randomInt } from 'node:crypto';
import type { CreateChargerBody, HostChargerDto, VehicleDto, WeeklySchedule } from '@charge-pk/shared';
import { bearer, login, type TestContext } from './helpers';

/** A tiny file that passes the JPEG content check. */
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);

export type Who = { token: string; userId: string; docs?: { cnicFront: string; cnicBack: string; utilityBill: string } };

export async function upload(ctx: TestContext, token: string, purpose: string, body: Buffer = JPEG, contentType = 'image/jpeg') {
  return ctx.app.inject({ method: 'POST', url: `/v1/files?purpose=${purpose}`, headers: { ...bearer(token), 'content-type': contentType }, payload: body });
}

export async function makeUser(ctx: TestContext, name = 'Test Person', host = false): Promise<Who> {
  const s = await login(ctx);
  const h = bearer(s.accessToken);
  await ctx.app.inject({ method: 'PATCH', url: '/v1/me', headers: h, payload: { name } });
  if (!host) return { token: s.accessToken, userId: s.user.id };
  await ctx.app.inject({ method: 'PUT', url: '/v1/me/roles', headers: h, payload: { roles: ['driver', 'host'], activeRole: 'host' } });
  const doc = async () => (await upload(ctx, s.accessToken, 'kyc_document')).json().id as string;
  return { token: s.accessToken, userId: s.user.id, docs: { cnicFront: await doc(), cnicBack: await doc(), utilityBill: await doc() } };
}

export async function makeStaff(ctx: TestContext): Promise<Who> {
  const staff = await makeUser(ctx, 'Staff Reviewer');
  await ctx.owner.query(`update users set staff_role = 'reviewer' where id = $1`, [staff.userId]);
  return staff;
}

const day = (start: string, end: string) => ({ enabled: true, start, end });
export const ALL_DAY: WeeklySchedule = {
  monday: day('00:00', '23:59'),
  tuesday: day('00:00', '23:59'),
  wednesday: day('00:00', '23:59'),
  thursday: day('00:00', '23:59'),
  friday: day('00:00', '23:59'),
  saturday: day('00:00', '23:59'),
  sunday: day('00:00', '23:59'),
};

export function listingBody(overrides: Partial<CreateChargerBody> = {}): Omit<CreateChargerBody, 'documents'> {
  return {
    name: 'Booking Test Bay',
    description: 'Driveway bay with a 7.4 kW wallbox for booking tests.',
    city: 'Lahore',
    area: 'Johar Town',
    street: 'Block G1',
    houseNo: '101',
    location: { lat: 31.3 + randomInt(0, 10_000) / 100_000, lng: 74.1 + randomInt(0, 10_000) / 100_000 },
    accessType: 'restricted',
    isGatedCommunity: false,
    brand: 'Zaptec',
    model: 'Go',
    hardwareType: 'wallbox',
    currentType: 'AC',
    connectors: ['type2'],
    powerKw: 7.4,
    phase: 'single',
    cableTethered: true,
    ocppSmart: false,
    isSolar: false,
    solarCapacityKw: null,
    hasBackupPower: false,
    safety: { earthingConfirmed: true, breakerConfirmed: true, safetyAcknowledged: true, electricianInstalled: true },
    parkingType: 'driveway',
    accessInstructions: 'Gate code 5150, bay on the right.',
    pricing: { energyPerKwhPaisa: 6000, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 20000, minBookingMinutes: 60 },
    schedule: ALL_DAY,
    instantBook: false,
    bufferMinutes: 30,
    ...overrides,
  };
}

/** A host with an approved, live listing. */
export async function liveCharger(ctx: TestContext, staff: Who, overrides: Partial<CreateChargerBody> = {}): Promise<{ host: Who; charger: HostChargerDto }> {
  const host = await makeUser(ctx, 'Host Person', true);
  const created = await ctx.app.inject({ method: 'POST', url: '/v1/host/chargers', headers: bearer(host.token), payload: { ...listingBody(overrides), documents: host.docs } });
  if (created.statusCode !== 201) throw new Error(`create failed: ${created.body}`);
  const approved = await ctx.app.inject({ method: 'POST', url: `/v1/admin/chargers/${created.json().id}/review`, headers: bearer(staff.token), payload: { decision: 'approve' } });
  if (approved.statusCode !== 200) throw new Error(`approve failed: ${approved.body}`);
  return { host, charger: approved.json() };
}

export async function addVehicle(ctx: TestContext, who: Who, overrides: Record<string, unknown> = {}): Promise<VehicleDto> {
  const res = await ctx.app.inject({
    method: 'POST',
    url: '/v1/vehicles',
    headers: bearer(who.token),
    payload: { make: 'BYD', model: 'Atto 3', batteryKwh: 60, connector: 'ccs2', plateNumber: `LEA-${randomInt(10, 99)}-${randomInt(1000, 9999)}`, rangeKm: 420, ...overrides },
  });
  if (res.statusCode !== 201) throw new Error(`vehicle failed: ${res.body}`);
  return res.json();
}

/** The next half hour at least `hoursAhead` from now, as ISO. */
export function slot(hoursAhead: number): string {
  const t = Date.now() + hoursAhead * 3_600_000;
  return new Date(Math.ceil(t / 1_800_000) * 1_800_000).toISOString();
}

/** A time in Pakistan (UTC+5): `daysAhead` days from today at hour:minute, as ISO. */
export function pktAt(daysAhead: number, hour: number, minute = 0): string {
  const today = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  const midnight = Date.parse(`${today}T00:00:00Z`) - 5 * 3_600_000;
  return new Date(midnight + daysAhead * 86_400_000 + (hour * 60 + minute) * 60_000).toISOString();
}
