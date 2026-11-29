/**
 * Money is always an integer number of paisa (1 PKR = 100 paisa).
 * Never store, send or add up PKR as a floating-point number.
 */

export type Paisa = number;

/** Largest amount we accept anywhere: PKR 10 crore. Guards against overflow and typos. */
export const MAX_PAISA = 100_000_000 * 100;

export function isPaisa(value: unknown): value is Paisa {
  return Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= MAX_PAISA;
}

export function assertPaisa(value: unknown, label = 'amount'): asserts value is Paisa {
  if (!isPaisa(value)) throw new RangeError(`${label} must be a non-negative integer number of paisa`);
}

/** Parses a PKR string such as "1,250.50" into paisa without floating-point maths. */
export function parsePkr(input: string): Paisa {
  const cleaned = input.replace(/[,\s]/g, '').replace(/^(Rs\.?|PKR)/i, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) throw new RangeError(`Not a PKR amount: ${input}`);
  const rupees = match[1] ?? '0';
  const paisaPart = (match[2] ?? '').padEnd(2, '0');
  const value = Number(rupees) * 100 + Number(paisaPart);
  assertPaisa(value);
  return value;
}

/** Splits an amount by a rate in basis points (1200 = 12%), rounding the fee half up. */
export function splitByBasisPoints(amount: Paisa, basisPoints: number): { fee: Paisa; remainder: Paisa } {
  assertPaisa(amount);
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10_000) {
    throw new RangeError('basisPoints must be an integer from 0 to 10000');
  }
  const fee = Math.floor((amount * basisPoints + 5_000) / 10_000);
  return { fee, remainder: amount - fee };
}

export function formatPaisa(amount: Paisa): string {
  assertPaisa(amount);
  const rupees = Math.floor(amount / 100).toLocaleString('en-PK');
  const paisa = String(amount % 100).padStart(2, '0');
  return `Rs ${rupees}.${paisa}`;
}
