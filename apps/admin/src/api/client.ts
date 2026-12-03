import { ApiError as ApiErrorSchema, AuthTokens, type VerifyOtpResponse } from '@charge-pk/shared';

/**
 * The console's only connection to the API.
 *
 * Tokens: the access token lives in memory only. The refresh token is kept in sessionStorage so a
 * page reload keeps you signed in, and closing the tab signs you out. Nothing goes in localStorage
 * except a random device id.
 */

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/v1';
export const API_ORIGIN = new URL(API_URL).origin;
const REFRESH_KEY = 'chargepk.staff.refresh';
const DEVICE_KEY = 'chargepk.staff.device';
const TIMEOUT_MS = 15_000;

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields: { path: string; message: string }[] = []
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

let accessToken: string | null = null;
const listeners = new Set<() => void>();

/** Called when the server ends the session, so the UI can show the sign-in screen. */
export function onSessionEnded(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function hasSession(): boolean {
  return accessToken !== null || sessionStorage.getItem(REFRESH_KEY) !== null;
}

export function saveSession(tokens: Pick<VerifyOtpResponse, 'accessToken' | 'refreshToken'>): void {
  accessToken = tokens.accessToken;
  sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function clearSession(): void {
  accessToken = null;
  sessionStorage.removeItem(REFRESH_KEY);
  for (const fn of listeners) fn();
}

/** A random id for this browser, so the account's session list shows it as one device. */
export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

async function send(method: string, path: string, body: unknown, token: string | null): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    throw new ApiRequestError('Could not reach the API. Check your connection.', 0, 'network_error');
  } finally {
    clearTimeout(timer);
  }
}

async function toError(res: Response): Promise<ApiRequestError> {
  try {
    const parsed = ApiErrorSchema.safeParse(await res.json());
    if (parsed.success) {
      const { code, message, details } = parsed.data.error;
      const fields = details && typeof details === 'object' && 'fields' in details && Array.isArray(details.fields) ? (details.fields as { path: string; message: string }[]) : [];
      return new ApiRequestError(message, res.status, code, fields);
    }
  } catch {
    // Not JSON.
  }
  return new ApiRequestError(`Unexpected response from the API (${res.status}).`, res.status, 'unexpected_response');
}

// One refresh at a time: the server treats a second use of a refresh token as theft.
let refreshing: Promise<string> | null = null;

function refresh(): Promise<string> {
  refreshing ??= (async () => {
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken) throw endSession();
    const res = await send('POST', '/auth/refresh', { refreshToken }, null);
    if (res.status === 401 || res.status === 403 || res.status === 400) throw endSession();
    if (!res.ok) throw await toError(res);
    const tokens = AuthTokens.parse(await res.json());
    saveSession(tokens);
    return tokens.accessToken;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function endSession(): ApiRequestError {
  clearSession();
  return new ApiRequestError('Your session has ended. Sign in again.', 401, 'session_ended');
}

async function authedResponse(method: string, path: string, body?: unknown): Promise<Response> {
  let token = accessToken ?? (await refresh());
  let res = await send(method, path, body, token);
  if (res.status === 401) {
    token = await refresh();
    res = await send(method, path, body, token);
    if (res.status === 401) throw endSession();
  }
  return res;
}

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const res = await authedResponse(method, path, body);
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Calls that happen before there is a session (sign-in). */
export async function publicApi<T>(path: string, body: unknown): Promise<T> {
  const res = await send('POST', path, body, null);
  if (!res.ok) throw await toError(res);
  return (await res.json()) as T;
}

/** A private image (identity document, dispute photo) as a blob: URL. Revoke it when done. */
export async function privateImage(path: string): Promise<string> {
  const res = await authedResponse('GET', path.replace(/^\/v1/, ''));
  if (!res.ok) throw await toError(res);
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) throw new ApiRequestError('That file is not an image.', 415, 'not_an_image');
  return URL.createObjectURL(blob);
}

export async function signOut(): Promise<void> {
  try {
    if (accessToken) await send('POST', '/auth/logout', undefined, accessToken);
  } finally {
    clearSession();
  }
}

/** A public file path from the API (listing photos, avatars) as a full URL. */
export const fileUrl = (path: string) => (path.startsWith('/v1/') ? `${API_ORIGIN}${path}` : path);
