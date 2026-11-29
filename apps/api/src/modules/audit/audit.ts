import type { Database } from '../../db/client';
import { auditLog } from '../../db/schema';

export type AuditActor = { type: 'user' | 'admin' | 'system'; id?: string | null };

export interface AuditEntry {
  actor: AuditActor;
  action: string;
  target?: { type: string; id: string };
  /** Field names and ids only: never secrets, codes, tokens or document contents. */
  metadata?: Record<string, unknown>;
}

/** Where the action came from. Pass the Fastify request (it has both fields) or build one. */
export interface AuditContext {
  ip?: string;
  id?: string;
}

type Executor = Pick<Database, 'insert'>;

export async function writeAudit(db: Executor, entry: AuditEntry, ctx?: AuditContext): Promise<void> {
  await db.insert(auditLog).values({
    actorType: entry.actor.type,
    actorId: entry.actor.id ?? null,
    action: entry.action,
    targetType: entry.target?.type ?? null,
    targetId: entry.target?.id ?? null,
    ip: ctx?.ip ?? null,
    requestId: ctx?.id ?? null,
    metadata: entry.metadata ?? {},
  });
}
