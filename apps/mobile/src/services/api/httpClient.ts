import { ApiError as ApiErrorSchema, AuthTokens } from '@charge-pk/shared';
import { ENV } from '@/config/env';
import { authSession } from './authSession';

/**
 * The only place in the app that talks HTTP to the Charge.pk API.
 * Screens never call this directly; repositories in src/services/api do.
 */

const TIMEOUT_MS = 15_000;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly retryAfterSeconds?: number,
    readonly requestId?: string
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

interface RequestOptions {
  body?: unknown;
  /** Send this file as the request body instead of JSON (uploads). */
  file?: { data: Blob; contentType: string };
  /** Send the signed-in user's access token. Default true. */
  auth?: boolean;
}

let onSessionEnded: () => void = () => {};

/** Called once at startup: what to do when the server ends the session (sign the UI out). */
export function setSessionEndedHandler(handler: () => void): void {
  onSessionEnded = handler;
}

async function rawRequest(method: Method, path: string, body: unknown, accessToken: string | null, file?: RequestOptions['file']) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${ENV.API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(file ? { 'Content-Type': file.contentType } : body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: file ? file.data : body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiRequestError('Could not reach Charge.pk. Check your connection and try again.', 0, 'network_error');
  } finally {
    clearTimeout(timer);
  }
}

async function toError(res: Response): Promise<ApiRequestError> {
  let parsed: ReturnType<typeof ApiErrorSchema.safeParse> | null = null;
  try {
    parsed = ApiErrorSchema.safeParse(await res.json());
  } catch {
    // Not JSON (for example a proxy error page).
  }
  if (parsed?.success) {
    const { code, message, requestId, details } = parsed.data.error;
    const retry =
      details && typeof details === 'object' && 'retryAfterSeconds' in details
        ? Number((details as { retryAfterSeconds: unknown }).retryAfterSeconds)
        : Number(res.headers.get('retry-after')) || undefined;
    return new ApiRequestError(message, res.status, code, retry, requestId);
  }
  return new ApiRequestError('Something went wrong. Please try again.', res.status, 'unexpected_response');
}

// Only one refresh may run at a time: the server treats a second use of the same
// refresh token as theft and signs the device out.
let refreshInFlight: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await authSession.getRefreshToken();
      if (!refreshToken) throw await endSession();
      const res = await rawRequest('POST', '/auth/refresh', { refreshToken }, null);
      if (res.status === 401 || res.status === 403) {
        const err = await toError(res);
        await endSession();
        throw err;
      }
      if (!res.ok) throw await toError(res); // server or network trouble: stay signed in
      const tokens = AuthTokens.parse(await res.json());
      await authSession.save(tokens);
      return tokens.accessToken;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function endSession(): Promise<ApiRequestError> {
  await authSession.clear();
  onSessionEnded();
  return new ApiRequestError('Your session has ended. Please sign in again.', 401, 'session_ended');
}

export async function apiRequest<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const auth = options.auth ?? true;
  let token = auth ? authSession.getAccessToken() ?? (await refreshAccessToken()) : null;

  let res = await rawRequest(method, path, options.body, token, options.file);

  // The access token expired in flight: refresh once and retry.
  if (auth && res.status === 401) {
    const err = await toError(res);
    if (err.code !== 'token_expired') {
      await endSession();
      throw err;
    }
    token = await refreshAccessToken();
    res = await rawRequest(method, path, options.body, token, options.file);
  }

  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const API_ORIGIN = ENV.API_URL.replace(/^(https?:\/\/[^/]+).*$/, '$1');

/** A full URL for a path the API returns, such as a photo at /v1/files/<id>. */
export function assetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  return /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`;
}
