/**
 * Adds the first seven charger listings (Lahore, Karachi, Islamabad and the M-2) and their
 * hosts as approved, live listings in the database. The app shows them like any other listing:
 * they come from the API, not from the app. Safe to run twice (it skips what exists).
 * Refused in production: real listings there come from real hosts through the app.
 *
 *   npm run db:seed -w apps/api
 */
import { and, eq, sql } from 'drizzle-orm';
import type { CreateChargerInput, WeeklySchedule } from '@charge-pk/shared';
import { createDatabase } from '../src/db/client';
import { chargers, users } from '../src/db/schema';
import { toColumns } from '../src/modules/chargers/chargers.dto';
import { approximateLocation } from '../src/modules/chargers/location';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data in production.');
  process.exit(1);
}

const day = (enabled: boolean, start = '08:00', end = '22:00') => ({ enabled, start, end });
const EVERY_DAY: WeeklySchedule = {
  monday: day(true),
  tuesday: day(true),
  wednesday: day(true),
  thursday: day(true),
  friday: day(true),
  saturday: day(true, '09:00', '23:00'),
  sunday: day(true, '09:00', '23:00'),
};
const ALL_DAY = Object.fromEntries(Object.keys(EVERY_DAY).map((d) => [d, day(true, '00:00', '23:59')])) as WeeklySchedule;
const SAFE = { earthingConfirmed: true, breakerConfirmed: true, safetyAcknowledged: true, electricianInstalled: true } satisfies CreateChargerInput['safety'];

/** Made-up numbers for the demo hosts (development databases only). */
const HOSTS = [
  { phone: '+923000000101', name: 'Hamza Khan', city: 'Lahore' },
  { phone: '+923000000102', name: 'Ayesha Malik', city: 'Lahore' },
  { phone: '+923000000103', name: 'Motorway Green Corridor', city: 'Lahore' },
  { phone: '+923000000104', name: 'Tariq Mansoor', city: 'Karachi' },
  { phone: '+923000000105', name: 'Usman Qureshi', city: 'Islamabad' },
  { phone: '+923000000106', name: 'Bilal Ahmed', city: 'Lahore' },
];

type Demo = { host: string; paused?: boolean; listing: Omit<CreateChargerInput, 'documents' | 'photoIds'> };
const base = {
  accessType: 'restricted',
  isGatedCommunity: true,
  cableTethered: true,
  ocppSmart: false,
  hasBackupPower: false,
  safety: SAFE,
  parkingType: 'driveway',
  accessInstructions: 'Ring the bell at the gate; the bay is on the left of the driveway.',
  schedule: EVERY_DAY,
  instantBook: false,
  bufferMinutes: 15,
  amenities: [],
  houseRules: ['Unplug and move your car when your booking ends.'],
} satisfies Partial<Omit<CreateChargerInput, 'documents' | 'photoIds'>>;

const DEMOS: Demo[] = [
  {
    host: 'Hamza Khan',
    listing: {
      ...base,
      name: 'DHA Phase 5 Solar Hub',
      description: 'Shaded driveway bay with a 22 kW wallbox, powered mostly by rooftop solar. Chai on request.',
      city: 'Lahore', area: 'DHA Phase 5', street: 'Sector C, Street 14', houseNo: '27', location: { lat: 31.4628, lng: 74.4085 },
      brand: 'Zaptec', model: 'Go', hardwareType: 'wallbox', currentType: 'AC', connectors: ['type2'], powerKw: 22, phase: 'three',
      isSolar: true, solarCapacityKw: 10,
      pricing: { energyPerKwhPaisa: 6500, parkingPerHourPaisa: 15000, overstayPerHourPaisa: 15000, minBookingMinutes: 60 },
      amenities: ['chai', 'wifi'],
    },
  },
  {
    host: 'Hamza Khan',
    paused: true,
    listing: {
      ...base,
      name: 'Gulberg Home Wallbox',
      description: 'Covered garage bay off Main Market with a 7.4 kW home wallbox.',
      city: 'Lahore', area: 'Gulberg II', street: 'Block B, Main Market', houseNo: '12-B', location: { lat: 31.5229, lng: 74.3478 },
      parkingType: 'garage', brand: 'Wallbox', model: 'Pulsar Plus', hardwareType: 'wallbox', currentType: 'AC', connectors: ['type2'], powerKw: 7.4, phase: 'single',
      isSolar: false, solarCapacityKw: null, bufferMinutes: 30,
      pricing: { energyPerKwhPaisa: 5500, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 10000, minBookingMinutes: 60 },
    },
  },
  {
    host: 'Ayesha Malik',
    listing: {
      ...base,
      name: 'Gulberg Rapid Station',
      description: 'DC fast charging just off MM Alam Road. 20 to 80 percent in about 40 minutes for most cars.',
      city: 'Lahore', area: 'Gulberg III', street: 'Near MM Alam Road', houseNo: '88', location: { lat: 31.511, lng: 74.3508 },
      accessType: '24_7', isGatedCommunity: false, parkingType: 'shared', brand: 'ABB', model: 'Terra 54', hardwareType: 'dc_fast', currentType: 'DC', connectors: ['ccs2'], powerKw: 50, phase: 'three',
      isSolar: false, solarCapacityKw: null, instantBook: true, schedule: ALL_DAY,
      pricing: { energyPerKwhPaisa: 8500, parkingPerHourPaisa: 20000, overstayPerHourPaisa: 20000, minBookingMinutes: 30 },
      amenities: ['wifi', 'restroom'],
    },
  },
  {
    host: 'Motorway Green Corridor',
    listing: {
      ...base,
      name: 'Bhera North M-2 Ultra-Fast Hub',
      description: 'Ultra-fast DC charging at the Bhera service area on the M-2, with a prayer room and food court next door.',
      city: 'M-2 Corridor', area: 'Bhera service area', street: 'M-2 Motorway, Bhera service area', houseNo: 'Bay 3', location: { lat: 32.4557, lng: 72.8882 },
      accessType: '24_7', isGatedCommunity: false, parkingType: 'shared', brand: 'Kempower', model: 'S-Series', hardwareType: 'dc_fast', currentType: 'DC', connectors: ['ccs2', 'chademo'], powerKw: 120, phase: 'three',
      isSolar: true, solarCapacityKw: 40, hasBackupPower: true, instantBook: true, schedule: ALL_DAY,
      pricing: { energyPerKwhPaisa: 10500, parkingPerHourPaisa: 30000, overstayPerHourPaisa: 30000, minBookingMinutes: 30 },
      amenities: ['prayer_room', 'restroom', 'chai'],
    },
  },
  {
    host: 'Tariq Mansoor',
    listing: {
      ...base,
      name: 'Clifton Block 4 Ocean Charge',
      description: 'DC charging a short walk from Dolmen Mall Clifton. Solar backed during the day.',
      city: 'Karachi', area: 'Clifton Block 4', street: 'Near Dolmen Mall', houseNo: 'D-14', location: { lat: 24.803, lng: 67.0318 },
      brand: 'Delta', model: 'DC Wallbox', hardwareType: 'dc_fast', currentType: 'DC', connectors: ['ccs2'], powerKw: 60, phase: 'three',
      isSolar: true, solarCapacityKw: 15,
      pricing: { energyPerKwhPaisa: 9000, parkingPerHourPaisa: 25000, overstayPerHourPaisa: 25000, minBookingMinutes: 30 },
    },
  },
  {
    host: 'Usman Qureshi',
    listing: {
      ...base,
      name: 'F-7 Jinnah Super Solar Point',
      description: 'Quiet street bay in F-7/1, almost entirely solar powered.',
      city: 'Islamabad', area: 'F-7/1', street: 'Street 28', houseNo: '5', location: { lat: 33.7158, lng: 73.0552 },
      parkingType: 'street', brand: 'Zaptec', model: 'Go', hardwareType: 'wallbox', currentType: 'AC', connectors: ['type2'], powerKw: 22, phase: 'three',
      isSolar: true, solarCapacityKw: 12, instantBook: true,
      pricing: { energyPerKwhPaisa: 6000, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 10000, minBookingMinutes: 60 },
    },
  },
  {
    host: 'Bilal Ahmed',
    paused: true,
    listing: {
      ...base,
      name: 'Model Town EcoCharge',
      description: 'Home charger in Model Town J Block, fully solar powered.',
      city: 'Lahore', area: 'Model Town', street: 'Block J', houseNo: '41', location: { lat: 31.4829, lng: 74.3219 },
      brand: 'Wallbox', model: 'Pulsar Plus', hardwareType: 'wallbox', currentType: 'AC', connectors: ['type2'], powerKw: 7.4, phase: 'single',
      isSolar: true, solarCapacityKw: 8,
      pricing: { energyPerKwhPaisa: 5500, parkingPerHourPaisa: 10000, overstayPerHourPaisa: 10000, minBookingMinutes: 60 },
    },
  },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set.');
  const { db, pool } = createDatabase(url, 1);
  try {
    const hostIds = new Map<string, string>();
    for (const h of HOSTS) {
      const [row] = await db
        .insert(users)
        .values({ phone: h.phone, name: h.name, city: h.city, roles: ['driver', 'host'], activeRole: 'host' })
        .onConflictDoUpdate({ target: users.phone, targetWhere: sql`status <> 'deleted'`, set: { name: h.name } })
        .returning({ id: users.id });
      hostIds.set(h.name, row!.id);
    }
    let added = 0;
    for (const d of DEMOS) {
      const hostId = hostIds.get(d.host)!;
      const [exists] = await db.select({ id: chargers.id }).from(chargers).where(and(eq(chargers.hostId, hostId), eq(chargers.name, d.listing.name)));
      if (exists) continue;
      const now = new Date();
      await db.insert(chargers).values({
        ...(toColumns({ ...d.listing, documents: { cnicFront: '', cnicBack: '', utilityBill: '' }, photoIds: [] }) as Omit<typeof chargers.$inferInsert, 'hostId' | 'publicLocation'>),
        // Verified before launch, outside the app: no document files on record.
        documents: {},
        hostId,
        publicLocation: approximateLocation(d.listing.location),
        status: 'approved',
        paused: d.paused ?? false,
        submittedAt: now,
        reviewedAt: now,
        approvedAt: now,
      });
      added++;
    }
    console.log(`Listings ready: ${HOSTS.length} hosts, ${added} new chargers (${DEMOS.length - added} already there).`);
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
