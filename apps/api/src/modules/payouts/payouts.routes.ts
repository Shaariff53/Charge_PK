import { and, count, desc, eq, inArray, sql, sum } from 'drizzle-orm';
import type { FastifyInstance, preHandlerHookHandler } from 'fastify';
import { PayoutAccountBody, PayoutRequestBody, type EarningsDto, type PayoutAccountDto } from '@charge-pk/shared';
import type { Config } from '../../config';
import type { Database } from '../../db/client';
import { bookings, payoutAccounts, payouts } from '../../db/schema';
import { AppError, parse } from '../../lib/errors';
import { encryptField } from '../../lib/crypto';
import { requireAuth } from '../../plugins/authenticate';
import { writeAudit } from '../audit/audit';
import { requireHost } from '../users/access';

const IBAN = /^PK[0-9]{2}[A-Z]{4}[0-9]{16}$/;
const WALLET = /^03[0-9]{9}$/;

/**
 * A host's earnings, worked out from their completed bookings (total minus Charge.pk's
 * commission), and their payout requests. Payouts are sent by the Charge.pk team until
 * automated transfers are connected.
 */
export async function payoutRoutes(app: FastifyInstance, { db, config, authenticate }: { db: Database; config: Config; authenticate: preHandlerHookHandler }): Promise<void> {
  app.addHook('preHandler', authenticate);

  const mask = (last4: string) => `•••• ${last4}`;

  async function accountOf(userId: string): Promise<PayoutAccountDto | null> {
    const [a] = await db.select().from(payoutAccounts).where(eq(payoutAccounts.userId, userId));
    return a ? { method: a.method, accountTitle: a.accountTitle, accountNumberMasked: mask(a.accountNumberLast4), bankName: a.bankName } : null;
  }

  async function earnings(userId: string): Promise<EarningsDto> {
    const [totals] = await db
      .select({
        gross: sum(bookings.totalPaisa).mapWith(Number),
        commission: sum(bookings.commissionPaisa).mapWith(Number),
        net: sum(bookings.hostPaisa).mapWith(Number),
        completed: count(),
      })
      .from(bookings)
      .where(and(eq(bookings.hostId, userId), eq(bookings.status, 'completed')));
    const history = await db.select().from(payouts).where(eq(payouts.hostId, userId)).orderBy(desc(payouts.createdAt)).limit(100);
    const pending = history.filter((p) => p.status === 'requested' || p.status === 'processing').reduce((a, p) => a + p.amountPaisa, 0);
    const paid = history.filter((p) => p.status === 'paid').reduce((a, p) => a + p.amountPaisa, 0);
    const net = totals?.net ?? 0;
    return {
      grossPaisa: totals?.gross ?? 0,
      commissionPaisa: totals?.commission ?? 0,
      netPaisa: net,
      availablePaisa: Math.max(0, net - pending - paid),
      pendingPayoutPaisa: pending,
      paidOutPaisa: paid,
      completedBookings: totals?.completed ?? 0,
      account: await accountOf(userId),
      payouts: history.map((p) => ({
        id: p.id,
        amountPaisa: p.amountPaisa,
        status: p.status,
        method: p.method,
        accountNumberMasked: mask(p.accountNumberLast4),
        reference: p.reference,
        createdAt: p.createdAt.toISOString(),
        settledAt: p.settledAt?.toISOString() ?? null,
      })),
    };
  }

  app.get('/v1/host/earnings', async (req) => {
    const { userId } = requireAuth(req);
    await requireHost(db, userId);
    return earnings(userId);
  });

  /** Where payouts go. The full number is encrypted at rest and never sent back. */
  app.put('/v1/host/payout-account', async (req) => {
    const { userId } = requireAuth(req);
    await requireHost(db, userId);
    const body = parse(PayoutAccountBody, req.body);
    if (body.accountNumber === undefined) {
      // Only the title or bank changes: the saved (encrypted) number stays.
      const [current] = await db.select({ method: payoutAccounts.method }).from(payoutAccounts).where(eq(payoutAccounts.userId, userId));
      if (!current || current.method !== body.method) {
        throw new AppError(400, 'validation_failed', 'Some fields are missing or invalid.', { fields: [{ path: 'accountNumber', message: 'Enter the account number' }] });
      }
      await db.update(payoutAccounts).set({ accountTitle: body.accountTitle, bankName: body.bankName ?? null }).where(eq(payoutAccounts.userId, userId));
      await writeAudit(db, { actor: { type: 'user', id: userId }, action: 'payout.account_updated', target: { type: 'user', id: userId }, metadata: { method: body.method } }, req);
      return accountOf(userId);
    }
    const number = body.accountNumber.replace(/[\s-]/g, '').toUpperCase();
    const valid = body.method === 'raast' ? IBAN.test(number) || WALLET.test(number) : WALLET.test(number);
    if (!valid) {
      throw new AppError(400, 'validation_failed', 'Some fields are missing or invalid.', {
        fields: [{ path: 'accountNumber', message: body.method === 'raast' ? 'Enter a PK IBAN (24 characters) or your Raast mobile number' : 'Enter the 11-digit wallet number, e.g. 03001234567' }],
      });
    }
    const values = {
      method: body.method,
      accountTitle: body.accountTitle,
      accountNumberEnc: encryptField(config.DATA_ENCRYPTION_KEY, number, `payout:${userId}`),
      accountNumberLast4: number.slice(-4),
      bankName: body.bankName ?? null,
    };
    await db.insert(payoutAccounts).values({ userId, ...values }).onConflictDoUpdate({ target: payoutAccounts.userId, set: values });
    await writeAudit(db, { actor: { type: 'user', id: userId }, action: 'payout.account_updated', target: { type: 'user', id: userId }, metadata: { method: body.method } }, req);
    return accountOf(userId);
  });

  /** Ask for (part of) the available balance to be paid out. */
  app.post('/v1/host/payouts', async (req, reply) => {
    const { userId } = requireAuth(req);
    await requireHost(db, userId);
    const { amountPaisa } = parse(PayoutRequestBody, req.body);
    // One request at a time per host, so two taps cannot both pass the balance check.
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`payout:${userId}`}))`);
      const [account] = await tx.select().from(payoutAccounts).where(eq(payoutAccounts.userId, userId));
      if (!account) throw new AppError(409, 'no_payout_account', 'Add your payout account first.');
      const [done] = await tx
        .select({ net: sum(bookings.hostPaisa).mapWith(Number) })
        .from(bookings)
        .where(and(eq(bookings.hostId, userId), eq(bookings.status, 'completed')));
      const [requested] = await tx
        .select({ total: sum(payouts.amountPaisa).mapWith(Number) })
        .from(payouts)
        .where(and(eq(payouts.hostId, userId), inArray(payouts.status, ['requested', 'processing', 'paid'])));
      const available = (done?.net ?? 0) - (requested?.total ?? 0);
      if (amountPaisa > available) throw new AppError(409, 'insufficient_balance', 'That is more than your available balance.');
      const [p] = await tx.insert(payouts).values({ hostId: userId, amountPaisa, method: account.method, accountNumberLast4: account.accountNumberLast4 }).returning();
      return p!;
    });
    await writeAudit(db, { actor: { type: 'user', id: userId }, action: 'payout.requested', target: { type: 'payout', id: result.id }, metadata: { amountPaisa } }, req);
    return reply.status(201).send(await earnings(userId));
  });
}
