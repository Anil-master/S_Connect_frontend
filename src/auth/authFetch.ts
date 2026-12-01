/**
 * fetch() wrapper used by the API client:
 *  1. adds `Authorization: Bearer <access token>`;
 *  2. on 401, refreshes once via POST /auth/refresh (concurrent 401s share one refresh, because the
 *     backend rotates refresh tokens and treats re-use as theft) and retries the request once;
 *  3. if the refresh fails, clears the session and calls onSessionExpired (-> login screen).
 * `authFetch.refresh()` forces the same shared refresh, e.g. to pick up a role granted on the server
 * (roles are inside the access token).
 */
import type { TokenStore } from './tokenStore';

type Fetch = (input: Request) => Promise<Response>;
type FetchImpl = (input: string, init?: RequestInit) => Promise<Response>;
export type AuthFetch = Fetch & { refresh: () => Promise<string | null> };

export type AuthFetchOptions = {
  baseUrl: string;
  store: TokenStore;
  onSessionExpired: () => void;
  fetchImpl?: FetchImpl;
};

export const REFRESH_PATH = '/api/v1/auth/refresh';
/** Endpoints where a 401 means "wrong credentials", not "access token expired". */
const NO_REFRESH_PATHS = [REFRESH_PATH, '/api/v1/auth/verify-otp', '/api/v1/auth/send-otp'];

export function createAuthFetch(options: AuthFetchOptions): AuthFetch {
  const { baseUrl, store, onSessionExpired } = options;
  const doFetch = options.fetchImpl ?? ((input, init) => fetch(input, init));
  let refreshing: Promise<string | null> | null = null;

  async function refreshAccessToken(): Promise<string | null> {
    const session = await store.load();
    if (!session) return null;
    try {
      const res = await doFetch(`${baseUrl}${REFRESH_PATH}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refreshToken }),
      });
      if (!res.ok) return null;
      const tokens = (await res.json()) as { access_token: string; refresh_token: string };
      await store.save({
        ...session,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
      });
      return tokens.access_token;
    } catch {
      return null;
    }
  }

  function sharedRefresh(): Promise<string | null> {
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  /**
   * Re-send the request as fetch(url, init) with a plain string body. Request objects with bodies
   * are not portable (Expo's native fetch reads whatwg-fetch internals; Node uses streams), and a
   * string body lets us replay the request after a refresh.
   */
  async function send(request: Request, body: string | undefined, token: string | undefined) {
    const headers = new Headers(request.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return doFetch(request.url, {
      method: request.method,
      headers,
      body,
      signal: request.signal,
    });
  }

  async function authFetch(request: Request): Promise<Response> {
    const body =
      request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text();
    const session = await store.load();
    const first = await send(request, body || undefined, session?.accessToken);

    const path = request.url.replace(/^[a-z]+:\/\/[^/]+/i, '').split(/[?#]/)[0] ?? '';
    if (first.status !== 401 || !session || NO_REFRESH_PATHS.includes(path)) return first;

    const newToken = await sharedRefresh();
    if (!newToken) {
      await store.clear();
      onSessionExpired();
      return first;
    }
    return send(request, body || undefined, newToken);
  }

  return Object.assign(authFetch, { refresh: sharedRefresh });
}
