import { describe, expect, it } from 'vitest';
import {
  formatPaisa,
  maskPhone,
  normalizePakistaniMobile,
  parsePkr,
  SetRolesBody,
  splitByBasisPoints,
  UpdateProfileBody,
} from './index';

describe('normalizePakistaniMobile', () => {
  it.each([
    ['03001234567', '+923001234567'],
    ['0300-1234567', '+923001234567'],
    ['+92 300 1234567', '+923001234567'],
    ['923001234567', '+923001234567'],
    ['00923001234567', '+923001234567'],
    ['(0345) 123 4567', '+923451234567'],
  ])('accepts %s', (input, e164) => {
    expect(normalizePakistaniMobile(input)).toMatchObject({ ok: true, e164 });
  });

  it.each([
    ['', 'empty'],
    ['abc03001234567', 'invalid_characters'],
    ['0300+1234567', 'invalid_characters'],
    ['+447700900123', 'not_mobile'],
    ['+15551234567', 'not_mobile'],
    ['0421234567', 'not_mobile'],
    ['030012345', 'too_short'],
    ['030012345678', 'too_long'],
  ])('rejects %s as %s', (input, error) => {
    expect(normalizePakistaniMobile(input)).toEqual({ ok: false, error });
  });

  it('rejects non-strings', () => {
    expect(normalizePakistaniMobile(3001234567)).toEqual({ ok: false, error: 'empty' });
  });

  it('masks numbers for logs', () => {
    expect(maskPhone('+923001234567')).toBe('+92 300 ***4567');
    expect(maskPhone('garbage')).toBe('***');
  });
});

describe('money', () => {
  it('parses PKR strings without float error', () => {
    expect(parsePkr('1,250.50')).toBe(125050);
    expect(parsePkr('Rs 0.1')).toBe(10);
    expect(parsePkr('65')).toBe(6500);
    expect(() => parsePkr('-5')).toThrow();
    expect(() => parsePkr('1.234')).toThrow();
  });

  it('splits commission and remainder so they always add back up', () => {
    for (const amount of [0, 1, 99, 6500, 123457, 99_999_999]) {
      const { fee, remainder } = splitByBasisPoints(amount, 1200);
      expect(fee + remainder).toBe(amount);
      expect(Number.isInteger(fee)).toBe(true);
    }
    expect(splitByBasisPoints(10000, 1200)).toEqual({ fee: 1200, remainder: 8800 });
  });

  it('formats paisa', () => {
    expect(formatPaisa(4865000)).toBe('Rs 48,650.00');
  });
});

describe('request schemas', () => {
  it('rejects fields a user must not set on their own profile', () => {
    expect(UpdateProfileBody.safeParse({ name: 'Ali Khan', roles: ['host'] }).success).toBe(false);
    expect(UpdateProfileBody.safeParse({ isVerified: true }).success).toBe(false);
    expect(UpdateProfileBody.safeParse({}).success).toBe(false);
    expect(UpdateProfileBody.safeParse({ name: 'Ali Khan', city: 'Lahore' }).success).toBe(true);
  });

  it('requires the active role to be one of the roles', () => {
    expect(SetRolesBody.safeParse({ roles: ['driver'], activeRole: 'host' }).success).toBe(false);
    expect(SetRolesBody.safeParse({ roles: ['driver', 'driver'], activeRole: 'driver' }).success).toBe(false);
    expect(SetRolesBody.safeParse({ roles: ['driver', 'host'], activeRole: 'host' }).success).toBe(true);
  });
});
