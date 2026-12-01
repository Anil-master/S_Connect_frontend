import { createAuthFetch, REFRESH_PATH } from '../authFetch';
import type { StoredSession, TokenStore } from '../tokenStore';

const BASE = 'http://api.test';

function memoryStore(
  initial: StoredSession | null,
): TokenStore & { current: () => StoredSession | null } {
  let s = initial;
  return {
    load: async () => s,
    save: async (v) => {
      s = v;
    },
    clear: async () => {
      s = null;
    },
    current: () => s,
  };
}

const session: StoredSession = {
  accessToken: 'old-access',
  refreshToken: 'refresh-1',
  userId: 'u1',
  phone: '+919000000001',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

type Call = { url: string; method: string; auth: string | null; body: string | null };

/**
 * Fake server: accepts only `validAccess`; /auth/refresh answers with `refreshResult`.
 */
function fakeServer(opts: { validAccess: string; refreshResult: () => Response }) {
  const calls: Call[] = [];
  const fetchImpl = jest.fn(async (input: RequestInfo, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const body = req.method === 'GET' ? null : await req.text();
    calls.push({ url: req.url, method: req.method, auth: req.headers.get('Authorization'), body });
    if (req.url.endsWith(REFRESH_PATH)) return opts.refreshResult();
    if (req.headers.get('Authorization') !== `Bearer ${opts.validAccess}`) {
      return json(401, { code: 'UNAUTHORIZED', message: 'Token expired' });
    }
    return json(200, { ok: true, echo: body });
  });
  return { calls, fetchImpl };
}

describe('createAuthFetch', () => {
  it('sends the stored access token', async () => {
    const store = memoryStore(session);
    const server = fakeServer({ validAccess: 'old-access', refreshResult: () => json(500, {}) });
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: jest.fn(),
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(new Request(`${BASE}/api/v1/bookings`));

    expect(res.status).toBe(200);
    expect(server.calls).toHaveLength(1);
    expect(server.calls[0]?.auth).toBe('Bearer old-access');
  });

  it('on 401 refreshes once, stores the rotated tokens and retries with the same body', async () => {
    const store = memoryStore(session);
    const server = fakeServer({
      validAccess: 'new-access',
      refreshResult: () => json(200, { access_token: 'new-access', refresh_token: 'refresh-2' }),
    });
    const onExpired = jest.fn();
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: onExpired,
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(
      new Request(`${BASE}/api/v1/bookings/b1/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'plans changed' }),
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, echo: '{"reason":"plans changed"}' });
    expect(server.calls.map((c) => c.url.replace(BASE, ''))).toEqual([
      '/api/v1/bookings/b1/cancel',
      REFRESH_PATH,
      '/api/v1/bookings/b1/cancel',
    ]);
    expect(server.calls[1]?.body).toBe(JSON.stringify({ refresh_token: 'refresh-1' }));
    expect(server.calls[2]?.auth).toBe('Bearer new-access');
    expect(store.current()).toMatchObject({
      accessToken: 'new-access',
      refreshToken: 'refresh-2',
      userId: 'u1',
    });
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('retries only once: a second 401 is returned, not looped', async () => {
    const store = memoryStore(session);
    const server = fakeServer({
      validAccess: 'never-valid',
      refreshResult: () => json(200, { access_token: 'new-access', refresh_token: 'refresh-2' }),
    });
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: jest.fn(),
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(new Request(`${BASE}/api/v1/bookings`));

    expect(res.status).toBe(401);
    expect(server.calls).toHaveLength(3); // request, refresh, one retry
  });

  it('clears the session and reports expiry when refresh fails', async () => {
    const store = memoryStore(session);
    const server = fakeServer({
      validAccess: 'new-access',
      refreshResult: () => json(401, { code: 'UNAUTHORIZED', message: 'Refresh token reused' }),
    });
    const onExpired = jest.fn();
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: onExpired,
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(new Request(`${BASE}/api/v1/bookings`));

    expect(res.status).toBe(401);
    expect(store.current()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('treats a network error during refresh as a failed refresh', async () => {
    const store = memoryStore(session);
    const server = fakeServer({
      validAccess: 'new-access',
      refreshResult: () => {
        throw new TypeError('Network request failed');
      },
    });
    const onExpired = jest.fn();
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: onExpired,
      fetchImpl: server.fetchImpl,
    });

    await authFetch(new Request(`${BASE}/api/v1/bookings`));

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(store.current()).toBeNull();
  });

  it('shares one refresh between concurrent 401s (refresh tokens rotate and cannot be reused)', async () => {
    const store = memoryStore(session);
    const server = fakeServer({
      validAccess: 'new-access',
      refreshResult: () => json(200, { access_token: 'new-access', refresh_token: 'refresh-2' }),
    });
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: jest.fn(),
      fetchImpl: server.fetchImpl,
    });

    const results = await Promise.all([
      authFetch(new Request(`${BASE}/api/v1/bookings`)),
      authFetch(new Request(`${BASE}/api/v1/users/me/verification`)),
      authFetch(new Request(`${BASE}/api/v1/bookings/b1`)),
    ]);

    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(server.calls.filter((c) => c.url.endsWith(REFRESH_PATH))).toHaveLength(1);
  });

  it('does not try to refresh for a wrong OTP (401 from verify-otp)', async () => {
    const store = memoryStore(session);
    const server = fakeServer({ validAccess: 'x', refreshResult: () => json(200, {}) });
    const onExpired = jest.fn();
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: onExpired,
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(
      new Request(`${BASE}/api/v1/auth/verify-otp`, { method: 'POST', body: '{}' }),
    );

    expect(res.status).toBe(401);
    expect(server.calls).toHaveLength(1);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('does not refresh when signed out', async () => {
    const store = memoryStore(null);
    const server = fakeServer({ validAccess: 'x', refreshResult: () => json(200, {}) });
    const onExpired = jest.fn();
    const authFetch = createAuthFetch({
      baseUrl: BASE,
      store,
      onSessionExpired: onExpired,
      fetchImpl: server.fetchImpl,
    });

    const res = await authFetch(new Request(`${BASE}/api/v1/bookings`));

    expect(res.status).toBe(401);
    expect(server.calls[0]?.auth).toBeNull();
    expect(server.calls).toHaveLength(1);
    expect(onExpired).not.toHaveBeenCalled();
  });
});
