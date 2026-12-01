/**
 * Opt-in smoke test against a RUNNING backend (seeded, in-memory, dev tools on):
 *   E2E_API_URL=http://localhost:8000 npm run test:e2e
 * Drives the customer flow through the same openapi-fetch client + refresh wrapper the app uses,
 * with the seeded companion accepting the request (what you would do in Swagger).
 */
import createClient from 'openapi-fetch';

import type { paths } from '@/api/schema';
import { createAuthFetch } from '@/auth/authFetch';
import type { StoredSession, TokenStore } from '@/auth/tokenStore';
import { startTimesOn } from '@/lib/slots';
import { toIstIso } from '@/lib/time';

const BASE = process.env.E2E_API_URL;
const run = BASE ? describe : describe.skip;

function memoryStore(): TokenStore {
  let s: StoredSession | null = null;
  return {
    load: async () => s,
    save: async (v) => {
      s = v;
    },
    clear: async () => {
      s = null;
    },
  };
}

async function signIn(phone: string) {
  const store = memoryStore();
  const client = createClient<paths>({
    baseUrl: BASE,
    fetch: createAuthFetch({ baseUrl: BASE!, store, onSessionExpired: () => {} }),
  });
  const sent = await client.POST('/api/v1/auth/send-otp', { body: { phone } });
  // 429 = a code was sent < 30 s ago; the previous code is still valid.
  expect([204, 429]).toContain(sent.response.status);
  const otp = await client.GET('/api/v1/dev/otp/{phone}', { params: { path: { phone } } });
  const tokens = await client.POST('/api/v1/auth/verify-otp', {
    body: { phone, code: otp.data!.code },
  });
  expect(tokens.error).toBeUndefined();
  await store.save({
    accessToken: tokens.data!.access_token,
    refreshToken: tokens.data!.refresh_token,
    userId: tokens.data!.user_id,
    phone,
  });
  return { client, store, tokens: tokens.data! };
}

run('customer booking flow against a live backend', () => {
  jest.setTimeout(30_000);

  it('signs in, books, gets accepted, pays (dev) and is confirmed', async () => {
    const customer = await signIn('+919000000001');
    const companion = await signIn('+919000000002');
    expect(customer.tokens.customer_verification).toBe('VERIFIED');

    // Refresh path: corrupt the access token, the wrapper must refresh and retry.
    const s = (await customer.store.load())!;
    await customer.store.save({ ...s, accessToken: 'expired' });
    const ver = await customer.client.GET('/api/v1/users/me/verification');
    expect(ver.data?.status).toBe('VERIFIED');
    expect((await customer.store.load())!.accessToken).not.toBe('expired');

    // Discover -> profile -> availability
    const search = await customer.client.GET('/api/v1/companions/search', {
      params: { query: { lat: 26.9124, lng: 75.7873, radius_km: 50, limit: 50 } },
    });
    const card = search.data!.items.find((c) => c.companion_id === companion.tokens.user_id);
    expect(card).toBeDefined();
    const profile = await customer.client.GET('/api/v1/companions/{companion_id}', {
      params: { path: { companion_id: card!.companion_id } },
    });
    const listing = profile.data!.listings[0]!;
    const now = Date.now();
    const slots = await customer.client.GET('/api/v1/companions/{companion_id}/availability', {
      params: {
        path: { companion_id: card!.companion_id },
        query: { start: toIstIso(now), end: toIstIso(now + 7 * 86_400_000) },
      },
    });
    expect(slots.error).toBeUndefined();
    const days = [...new Set(slots.data!.map((x) => x.start_at.slice(0, 10)))];
    let start: Date | undefined;
    for (let i = 0; i < 8 && !start; i++) {
      const day = toIstIso(now + i * 86_400_000).slice(0, 10);
      start = startTimesOn(slots.data!, listing, day)[0];
    }
    expect(days.length).toBeGreaterThan(0);
    expect(start).toBeDefined();

    // Request (price comes back from the server)
    const created = await customer.client.POST('/api/v1/bookings', {
      body: {
        companion_id: card!.companion_id,
        listing_id: listing.id,
        start_at: toIstIso(start!),
        duration_minutes: 60,
        meeting_point: { label: 'E2E test cafe', lat: 26.91, lng: 75.79 },
      },
    });
    expect(created.error).toBeUndefined();
    const b = created.data!;
    expect(b.status).toBe('REQUESTED');
    expect(b.amount_paise).toBeGreaterThan(0);

    // Companion accepts (Swagger step in the manual script)
    const accepted = await companion.client.POST('/api/v1/bookings/{booking_id}/accept', {
      params: { path: { booking_id: b.id } },
    });
    expect(accepted.data?.status).toBe('ACCEPTED_AWAITING_PAYMENT');

    // Order + dev payment
    const order = await customer.client.POST('/api/v1/payments/create-order', {
      params: { query: { booking_id: b.id } },
    });
    expect(order.data?.amount_paise).toBe(b.amount_paise);
    const paid = await customer.client.POST('/api/v1/dev/bookings/{booking_id}/simulate-payment', {
      params: { path: { booking_id: b.id } },
    });
    expect(paid.data?.booking_status).toBe('CONFIRMED');

    // Start code opens 15 min before start: a 403 with details.available_from now.
    const code = await customer.client.GET('/api/v1/bookings/{booking_id}/start-code', {
      params: { path: { booking_id: b.id } },
    });
    expect(code.response.status).toBe(403);
    expect(code.error).toMatchObject({ code: 'FORBIDDEN' });
    expect(typeof (code.error as { details: Record<string, unknown> }).details.available_from).toBe(
      'string',
    );

    // Clean up: customer cancels (paid, >= 3 h ahead -> backend applies its refund tier).
    const cancelled = await customer.client.POST('/api/v1/bookings/{booking_id}/cancel', {
      params: { path: { booking_id: b.id } },
      body: { reason: 'e2e cleanup' },
    });
    expect(cancelled.data?.status).toBe('CANCELLED');
  });
});
