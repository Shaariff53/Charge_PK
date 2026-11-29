import { Redis } from 'ioredis';

export function createRedis(url: string): Redis {
  return new Redis(url, {
    maxRetriesPerRequest: 2,
    enableAutoPipelining: true,
    // Fail fast instead of queueing commands forever while Valkey is down.
    enableOfflineQueue: false,
    lazyConnect: true,
  });
}

// INCR with an expiry set on the first hit, as one atomic step. Returns [count, secondsLeft].
const INCR_WINDOW = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return {count, redis.call('TTL', KEYS[1])}
`;

/** Fixed-window counter. Returns whether this hit is within the limit and when the window resets. */
export async function hitLimit(
  redis: Redis,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; count: number; retryAfterSeconds: number }> {
  const [count, ttl] = (await redis.eval(INCR_WINDOW, 1, key, windowSeconds)) as [number, number];
  return { allowed: count <= limit, count, retryAfterSeconds: Math.max(ttl, 1) };
}
