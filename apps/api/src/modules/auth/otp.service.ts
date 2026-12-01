import type { Redis } from 'ioredis';
import { maskPhone } from '@charge-pk/shared';
import type { Config } from '../../config';
import { generateOtpCode, hmacHex, safeEqualHex } from '../../lib/crypto';
import { AppError, Errors } from '../../lib/errors';
import { hitLimit } from '../../lib/redis';
import { otpMessage, type SmsProvider } from './sms';

/**
 * One-time login codes.
 *
 * - Codes come from a secure random source and are stored only as an HMAC, for OTP_TTL_SECONDS.
 * - Each code allows OTP_MAX_ATTEMPTS guesses, then it is destroyed.
 * - Sending is limited per phone (10 minutes and per day), per IP, and by a resend cooldown,
 *   which caps both brute force and SMS cost.
 * - Failed verifications are also limited per IP, to stop one client guessing across many phones.
 */

const keys = {
  code: (phone: string) => `otp:code:${phone}`,
  cooldown: (phone: string) => `otp:cooldown:${phone}`,
  phone10m: (phone: string) => `rl:otp:phone10m:${phone}`,
  phoneDay: (phone: string) => `rl:otp:phoneday:${phone}`,
  ip: (ip: string) => `rl:otp:ip1h:${ip}`,
  failedIp: (ip: string) => `rl:otpfail:ip1h:${ip}`,
};

// Count one attempt and return the stored hash and the attempt number, atomically.
const TAKE_ATTEMPT = `
if redis.call('EXISTS', KEYS[1]) == 0 then return nil end
local attempts = redis.call('HINCRBY', KEYS[1], 'attempts', 1)
return {redis.call('HGET', KEYS[1], 'hash'), attempts}
`;

export type OtpLogger = { info: (obj: object, msg: string) => void; warn: (obj: object, msg: string) => void };

export class OtpService {
  constructor(
    private readonly redis: Redis,
    private readonly sms: SmsProvider,
    private readonly config: Config,
    private readonly log: OtpLogger
  ) {}

  private hash(phone: string, code: string): string {
    return hmacHex(this.config.OTP_HMAC_SECRET, 'otp-v1', phone, code);
  }

  async request(phone: string, ip: string): Promise<{ expiresInSeconds: number; resendAfterSeconds: number }> {
    const c = this.config;

    const limited = async (key: string, limit: number, window: number) => {
      const result = await hitLimit(this.redis, key, limit, window);
      if (!result.allowed) {
        this.log.warn({ phone: maskPhone(phone), limit: key.split(':')[2] }, 'OTP request rate limited');
        throw Errors.tooManyRequests(result.retryAfterSeconds);
      }
    };
    const cooldownError = (ttl: number) =>
      new AppError(429, 'otp_cooldown', 'Please wait before requesting another code.', {
        retryAfterSeconds: Math.max(ttl, 1),
      }, { 'retry-after': String(Math.max(ttl, 1)) });

    // 1. Every request counts against the per-IP limit, so one client cannot spam.
    await limited(keys.ip(ip), c.OTP_MAX_PER_IP_PER_HOUR, 3600);

    // 2. Too soon after the last code: refuse without using up one of the number's sends,
    //    so tapping "Resend" early never locks a real user out.
    const cooldownTtl = await this.redis.ttl(keys.cooldown(phone));
    if (cooldownTtl > 0) throw cooldownError(cooldownTtl);

    // 3. Only requests that will really send an SMS count against the per-number limits.
    await limited(keys.phone10m(phone), c.OTP_MAX_PER_PHONE_PER_10_MIN, 600);
    await limited(keys.phoneDay(phone), c.OTP_MAX_PER_PHONE_PER_DAY, 86_400);

    // Two simultaneous requests can both pass step 2; only one may send.
    const cooldownSet = await this.redis.set(keys.cooldown(phone), '1', 'EX', c.OTP_RESEND_COOLDOWN_SECONDS, 'NX');
    if (cooldownSet === null) throw cooldownError(await this.redis.ttl(keys.cooldown(phone)));

    const code = generateOtpCode();
    // A new code replaces any previous one, with a fresh attempt counter.
    await this.redis
      .multi()
      .del(keys.code(phone))
      .hset(keys.code(phone), 'hash', this.hash(phone, code), 'attempts', '0')
      .expire(keys.code(phone), c.OTP_TTL_SECONDS)
      .exec();

    try {
      await this.sms.send(phone, otpMessage(code, c.OTP_TTL_SECONDS));
    } catch (err) {
      await this.redis.del(keys.code(phone), keys.cooldown(phone));
      this.log.warn({ phone: maskPhone(phone), provider: this.sms.name, err }, 'SMS send failed');
      throw new AppError(503, 'sms_unavailable', 'We could not send the code right now. Please try again shortly.');
    }

    this.log.info({ phone: maskPhone(phone), provider: this.sms.name }, 'OTP sent');
    return { expiresInSeconds: c.OTP_TTL_SECONDS, resendAfterSeconds: c.OTP_RESEND_COOLDOWN_SECONDS };
  }

  /** Throws unless the code is right. A correct code can be used exactly once. */
  async verify(phone: string, code: string, ip: string): Promise<void> {
    const c = this.config;
    const failKey = keys.failedIp(ip);
    const failures = Number((await this.redis.get(failKey)) ?? 0);
    if (failures >= c.OTP_MAX_FAILED_VERIFY_PER_IP_PER_HOUR) {
      throw Errors.tooManyRequests(Math.max(await this.redis.ttl(failKey), 1));
    }

    const taken = (await this.redis.eval(TAKE_ATTEMPT, 1, keys.code(phone))) as [string, number] | null;
    const fail = async (): Promise<never> => {
      await hitLimit(this.redis, failKey, c.OTP_MAX_FAILED_VERIFY_PER_IP_PER_HOUR, 3600);
      // Same message whether the code is wrong, expired or used up: nothing to learn from it.
      throw new AppError(400, 'invalid_code', 'That code is wrong or has expired. Request a new code.');
    };

    if (!taken) return fail();
    const [storedHash, attempts] = taken;
    if (attempts > c.OTP_MAX_ATTEMPTS) {
      await this.redis.del(keys.code(phone));
      return fail();
    }
    if (!safeEqualHex(storedHash, this.hash(phone, code))) {
      if (attempts >= c.OTP_MAX_ATTEMPTS) await this.redis.del(keys.code(phone));
      return fail();
    }

    // DEL returns 0 if a parallel request already consumed this code: only one of them wins.
    const deleted = await this.redis.del(keys.code(phone));
    if (deleted !== 1) return fail();
  }
}
