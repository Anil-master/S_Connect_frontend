import createClient from 'openapi-fetch';

import { createAuthFetch } from '@/auth/authFetch';
import { tokenStore } from '@/auth/tokenStore';
import { API_URL } from '@/lib/config';

import { toApiError } from './errors';
import type { paths } from './schema';

let sessionExpiredHandler: () => void = () => {};
/** The session provider registers how to react when refresh fails (sign out -> login). */
export function setSessionExpiredHandler(handler: () => void) {
  sessionExpiredHandler = handler;
}

const authFetch = createAuthFetch({
  baseUrl: API_URL,
  store: tokenStore,
  onSessionExpired: () => sessionExpiredHandler(),
});

/**
 * Get new tokens now (shared with any refresh already running). Returns false when the session
 * could not be refreshed. Used after the server grants a role, which lives in the access token.
 */
export async function refreshSession(): Promise<boolean> {
  return (await authFetch.refresh()) !== null;
}

/** Typed client generated from the backend OpenAPI (src/api/schema.d.ts). */
export const api = createClient<paths>({ baseUrl: API_URL, fetch: authFetch });

type FetchResult<T> = { data?: T; error?: unknown; response: Response };

/**
 * Await an openapi-fetch call and return its data, or throw ApiError with the backend's
 * {code, message, details}. Network failures become ApiError code NETWORK_ERROR.
 */
export async function unwrap<T>(call: Promise<FetchResult<T>>): Promise<T> {
  let result: FetchResult<T>;
  try {
    result = await call;
  } catch {
    throw toApiError(0, undefined);
  }
  if (!result.response.ok) throw toApiError(result.response.status, result.error);
  return result.data as T;
}
