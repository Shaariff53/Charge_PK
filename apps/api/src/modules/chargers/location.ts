import { randomInt } from 'node:crypto';
import type { LatLng } from '@charge-pk/shared';

const M_PER_DEG_LAT = 111_320;
const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/**
 * The point drivers see before a booking: 150 to 350 m from the charger in a random direction.
 * Chosen once per location and stored (never recomputed per request), so it cannot be averaged out.
 * The database checks it stays 100 to 500 m away.
 */
export function approximateLocation(p: LatLng): LatLng {
  const distanceM = randomInt(150, 351);
  const bearing = (randomInt(0, 360_000) / 1000) * (Math.PI / 180);
  const dLat = (distanceM * Math.cos(bearing)) / M_PER_DEG_LAT;
  const dLng = (distanceM * Math.sin(bearing)) / (M_PER_DEG_LAT * Math.cos((p.lat * Math.PI) / 180));
  return { lat: round(p.lat + dLat, 6), lng: round(p.lng + dLng, 6) };
}

/** Today's date in Pakistan (UTC+5, no daylight saving), as YYYY-MM-DD. */
export function todayInPakistan(now = Date.now()): string {
  return new Date(now + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
