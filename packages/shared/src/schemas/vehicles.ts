import { z } from 'zod';
import { Connector } from './chargers';

/** A driver's car. Bookings check its connector against the charger's. */
export const PLATE_PATTERN = /^[A-Z]{1,4}-?[0-9]{1,4}-?[0-9]{1,4}$/;

export const VehicleBody = z.strictObject({
  make: z.string().trim().min(1).max(40),
  model: z.string().trim().min(1).max(60),
  batteryKwh: z.number().min(5).max(250),
  connector: Connector,
  /** Pakistani registration, e.g. LEA-24-9102. Stored upper case. */
  plateNumber: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase().replace(/\s+/g, '-'))
    .pipe(z.string().regex(PLATE_PATTERN, 'Use the plate as written, e.g. LEA-24-9102')),
  rangeKm: z.number().int().min(50).max(1200),
});
export type VehicleBody = z.input<typeof VehicleBody>;

export const UpdateVehicleBody = VehicleBody.partial().refine((b) => Object.keys(b).length > 0, { message: 'Nothing to change' });
export type UpdateVehicleBody = z.input<typeof UpdateVehicleBody>;

export const VehicleDto = z.object({
  id: z.uuid(),
  make: z.string(),
  model: z.string(),
  batteryKwh: z.number(),
  connector: Connector,
  plateNumber: z.string(),
  rangeKm: z.number().int(),
  isDefault: z.boolean(),
  createdAt: z.string(),
});
export type VehicleDto = z.infer<typeof VehicleDto>;

/** A Type 2 (AC) charger also charges cars with a CCS 2 inlet, which includes the Type 2 pins. */
export function connectorFits(vehicle: Connector, chargerConnectors: readonly Connector[]): boolean {
  return chargerConnectors.includes(vehicle) || (vehicle === 'ccs2' && chargerConnectors.includes('type2'));
}
