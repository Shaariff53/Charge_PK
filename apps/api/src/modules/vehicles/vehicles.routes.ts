import { and, asc, count, desc, eq, isNull, ne } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { UpdateVehicleBody, VehicleBody, type VehicleDto } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { vehicles, type Vehicle } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { requireAuth } from '../../plugins/authenticate';
import { loadActiveUser } from '../users/access';

const MAX_VEHICLES = 10;
const IdParams = z.strictObject({ id: z.uuid() });

export function toVehicleDto(v: Vehicle): VehicleDto {
  return {
    id: v.id,
    make: v.make,
    model: v.model,
    batteryKwh: v.batteryKwh,
    connector: v.connector,
    plateNumber: v.plateNumber,
    rangeKm: v.rangeKm,
    isDefault: v.isDefault,
    createdAt: v.createdAt.toISOString(),
  };
}

/** Postgres unique violation (drizzle may wrap the driver error in `cause`). */
export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === '23505' || e?.cause?.code === '23505';
}

/** A driver's cars. Only ever the caller's own: other people's vehicles answer 404. */
export async function vehicleRoutes(app: FastifyInstance, { db, authenticate }: { db: Database; authenticate: preHandlerHookHandler }): Promise<void> {
  app.addHook('preHandler', authenticate);

  const mine = (userId: string) => and(eq(vehicles.userId, userId), isNull(vehicles.deletedAt));

  async function list(userId: string): Promise<{ vehicles: VehicleDto[] }> {
    const rows = await db.select().from(vehicles).where(mine(userId)).orderBy(desc(vehicles.isDefault), asc(vehicles.createdAt));
    return { vehicles: rows.map(toVehicleDto) };
  }

  app.get('/v1/vehicles', async (req) => {
    const { userId } = requireAuth(req);
    return list(userId);
  });

  app.post('/v1/vehicles', async (req, reply) => {
    const { userId } = requireAuth(req);
    const body = parse(VehicleBody, req.body);
    await loadActiveUser(db, userId);
    const [{ value: existing } = { value: 0 }] = await db.select({ value: count() }).from(vehicles).where(mine(userId));
    if (existing >= MAX_VEHICLES) throw new AppError(409, 'vehicle_limit', `You can save up to ${MAX_VEHICLES} vehicles.`);
    try {
      // The first car becomes the default.
      const [row] = await db
        .insert(vehicles)
        .values({ ...body, userId, isDefault: existing === 0 })
        .returning();
      return reply.status(201).send(toVehicleDto(row!));
    } catch (err) {
      if (isUniqueViolation(err)) throw new AppError(409, 'duplicate_plate', 'You already saved a car with this number plate.');
      throw err;
    }
  });

  app.patch('/v1/vehicles/:id', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    const body = parse(UpdateVehicleBody, req.body);
    try {
      const [row] = await db.update(vehicles).set(body).where(and(eq(vehicles.id, id), mine(userId))).returning();
      if (!row) throw Errors.notFound('No such vehicle.');
      return toVehicleDto(row);
    } catch (err) {
      if (isUniqueViolation(err)) throw new AppError(409, 'duplicate_plate', 'You already saved a car with this number plate.');
      throw err;
    }
  });

  app.post('/v1/vehicles/:id/default', async (req) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await db.transaction(async (tx) => {
      const [target] = await tx.select({ id: vehicles.id }).from(vehicles).where(and(eq(vehicles.id, id), mine(userId)));
      if (!target) throw Errors.notFound('No such vehicle.');
      await tx.update(vehicles).set({ isDefault: false }).where(and(mine(userId), ne(vehicles.id, id)));
      await tx.update(vehicles).set({ isDefault: true }).where(eq(vehicles.id, id));
    });
    return list(userId);
  });

  /** Removes a car from the list. Past bookings keep showing it. */
  app.delete('/v1/vehicles/:id', async (req, reply) => {
    const { userId } = requireAuth(req);
    const { id } = parse(IdParams, req.params);
    await db.transaction(async (tx) => {
      const [target] = await tx.select({ isDefault: vehicles.isDefault }).from(vehicles).where(and(eq(vehicles.id, id), mine(userId)));
      if (!target) throw Errors.notFound('No such vehicle.');
      await tx.update(vehicles).set({ deletedAt: new Date(), isDefault: false }).where(eq(vehicles.id, id));
      // If it was the default, the oldest remaining car takes over.
      if (target.isDefault) {
        const [next] = await tx.select({ id: vehicles.id }).from(vehicles).where(mine(userId)).orderBy(asc(vehicles.createdAt)).limit(1);
        if (next) await tx.update(vehicles).set({ isDefault: true }).where(eq(vehicles.id, next.id));
      }
    });
    return reply.status(204).send();
  });
}
