import type { ZodType } from 'zod';

/**
 * An error that is safe to show to the client. Anything that is not an AppError
 * is reported to the client as a generic 500, with details only in the server log.
 */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
    readonly headers?: Record<string, string>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Errors = {
  unauthorized: (message = 'Sign in to continue.') => new AppError(401, 'unauthorized', message),
  forbidden: (message = 'You do not have access to this.') => new AppError(403, 'forbidden', message),
  notFound: (message = 'Not found.') => new AppError(404, 'not_found', message),
  tooManyRequests: (retryAfterSeconds: number, message = 'Too many requests. Please wait and try again.') =>
    new AppError(429, 'rate_limited', message, { retryAfterSeconds }, { 'retry-after': String(retryAfterSeconds) }),
};

/**
 * Validates untrusted input against a schema. On failure it reports which fields are wrong
 * and why, but never echoes the submitted values back.
 */
export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
  throw new AppError(400, 'validation_failed', 'Some fields are missing or invalid.', { fields });
}
