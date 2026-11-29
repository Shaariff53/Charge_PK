/**
 * Pakistani mobile number normalisation.
 *
 * The server only ever stores and compares numbers in E.164 form (+923XXXXXXXXX).
 * Only Pakistani mobile numbers are accepted. Refusing every other country blocks
 * SMS pumping fraud, where bots trigger OTP texts to premium-rate foreign numbers.
 */

export type PhoneErrorCode = 'empty' | 'invalid_characters' | 'not_mobile' | 'too_short' | 'too_long';

export type PhoneResult =
  | { ok: true; e164: string; national: string; display: string }
  | { ok: false; error: PhoneErrorCode };

/** Characters a person may type around the digits. Anything else is rejected, not stripped. */
const ALLOWED_INPUT = /^[\d\s()+-]+$/;

export function normalizePakistaniMobile(input: unknown): PhoneResult {
  if (typeof input !== 'string' || input.trim() === '') return { ok: false, error: 'empty' };

  const trimmed = input.trim();
  if (trimmed.length > 32 || !ALLOWED_INPUT.test(trimmed)) {
    return { ok: false, error: 'invalid_characters' };
  }
  // A plus sign is only meaningful as the very first character.
  if (trimmed.lastIndexOf('+') > 0) return { ok: false, error: 'invalid_characters' };

  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = digits.slice(4);
  else if (digits.startsWith('92')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  else if (trimmed.startsWith('+')) return { ok: false, error: 'not_mobile' }; // another country code

  if (digits.length === 0) return { ok: false, error: 'empty' };
  if (!digits.startsWith('3')) return { ok: false, error: 'not_mobile' };
  if (digits.length < 10) return { ok: false, error: 'too_short' };
  if (digits.length > 10) return { ok: false, error: 'too_long' };

  return {
    ok: true,
    e164: `+92${digits}`,
    national: `0${digits}`,
    display: `+92 ${digits.slice(0, 3)} ${digits.slice(3)}`,
  };
}

/** Masks a number for logs and support screens: +92 300 ***4567 */
export function maskPhone(e164: string): string {
  if (!/^\+92\d{10}$/.test(e164)) return '***';
  return `+92 ${e164.slice(3, 6)} ***${e164.slice(-4)}`;
}
