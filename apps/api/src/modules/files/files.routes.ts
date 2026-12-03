import { createHash } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { MAX_UPLOAD_BYTES, UploadQuery, type FileDto, type FilePurpose } from '@charge-pk/shared';
import type { Database } from '../../db/client';
import { files, users } from '../../db/schema';
import { AppError, Errors, parse } from '../../lib/errors';
import { hitLimit } from '../../lib/redis';
import { requireAuth } from '../../plugins/authenticate';
import { loadActiveUser } from '../users/access';

const UPLOADS_PER_DAY = 60;
const IdParams = z.strictObject({ id: z.uuid() });
/** Listing photos and avatars can be shown by URL (an image tag cannot send a token). */
const PUBLIC_PURPOSES: FilePurpose[] = ['charger_photo', 'avatar'];

export const fileUrl = (id: string) => `/v1/files/${id}`;

/** The real type of an image, from its first bytes, whatever the client claims. */
export function sniffImage(b: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

/** Throws unless every id is a file this user uploaded for this purpose. */
export async function assertOwnFiles(db: Database, userId: string, ids: string[], purpose: FilePurpose): Promise<void> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return;
  const rows = await db
    .select({ id: files.id })
    .from(files)
    .where(and(inArray(files.id, unique), eq(files.ownerId, userId), eq(files.purpose, purpose)));
  if (rows.length !== unique.length) {
    throw new AppError(400, 'validation_failed', 'Some fields are missing or invalid.', { fields: [{ path: purpose, message: 'Upload the file again' }] });
  }
}

type Authenticate = (req: FastifyRequest, reply: FastifyReply) => Promise<void>;

export async function fileRoutes(app: FastifyInstance, { db, redis, authenticate }: { db: Database; redis: Redis; authenticate: Authenticate }): Promise<void> {
  app.addContentTypeParser(['image/jpeg', 'image/png', 'image/webp'], { parseAs: 'buffer', bodyLimit: MAX_UPLOAD_BYTES }, (_req, body, done) => done(null, body));

  /** Upload one image: the request body is the file itself (Content-Type image/jpeg, png or webp). */
  app.post('/v1/files', { bodyLimit: MAX_UPLOAD_BYTES, preHandler: authenticate }, async (req, reply): Promise<FileDto> => {
    const { userId } = requireAuth(req);
    const { purpose } = parse(UploadQuery, req.query);
    await loadActiveUser(db, userId);
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0) throw new AppError(415, 'unsupported_media_type', 'Send a JPEG, PNG or WebP image.');
    const type = sniffImage(body);
    if (!type || type !== req.headers['content-type']?.split(';')[0]?.trim()) {
      throw new AppError(415, 'unsupported_media_type', 'Send a JPEG, PNG or WebP image.');
    }
    const limit = await hitLimit(redis, `rl:upload:${userId}`, UPLOADS_PER_DAY, 86_400);
    if (!limit.allowed) throw Errors.tooManyRequests(limit.retryAfterSeconds, 'You have uploaded a lot of files today. Please try again tomorrow.');

    const [row] = await db
      .insert(files)
      .values({ ownerId: userId, purpose, contentType: type, sizeBytes: body.length, sha256: createHash('sha256').update(body).digest('hex'), data: body })
      .returning({ id: files.id });
    reply.status(201);
    return { id: row!.id, url: fileUrl(row!.id), contentType: type, sizeBytes: body.length };
  });

  /**
   * Download. Listing photos and avatars are served by their unguessable id. Verification
   * documents and dispute photos need a token, and only their owner or staff get them.
   */
  app.get('/v1/files/:id', async (req, reply) => {
    const { id } = parse(IdParams, req.params);
    const [file] = await db.select().from(files).where(eq(files.id, id));
    if (!file) throw Errors.notFound();
    if (!PUBLIC_PURPOSES.includes(file.purpose)) {
      await authenticate(req, reply);
      const { userId } = requireAuth(req);
      if (userId !== file.ownerId) {
        const [viewer] = await db.select({ staffRole: users.staffRole, status: users.status }).from(users).where(eq(users.id, userId));
        if (!viewer?.staffRole || viewer.status !== 'active') throw Errors.notFound();
      }
    }
    reply
      .header('content-type', file.contentType)
      .header('cache-control', PUBLIC_PURPOSES.includes(file.purpose) ? 'public, max-age=31536000, immutable' : 'private, no-store')
      // The app (another origin on web) shows these images.
      .header('cross-origin-resource-policy', 'cross-origin')
      .header('content-disposition', 'inline');
    return reply.send(file.data);
  });
}
