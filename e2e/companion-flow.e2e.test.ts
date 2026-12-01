/**
 * Opt-in smoke test of companion mode against a RUNNING backend (seeded, in-memory, dev tools on):
 *   E2E_API_URL=http://localhost:8000 npm run test:e2e
 * A new phone number applies to become a companion, the seeded admin approves (the Swagger step),
 * the new companion lists, adds availability, and receives and accepts a request.
 */
import createClient from 'openapi-fetch';

import type { paths } from '@/api/schema';
import { createAuthFetch } from '@/auth/authFetch';
import { rolesFromAccessToken } from '@/auth/jwt';
import type { StoredSession, TokenStore } from '@/auth/tokenStore';
import { firstIncompleteStep, missingConsents } from '@/lib/applicationWizard';
import { windowRange } from '@/lib/calendar';
import { istDayKey } from '@/lib/time';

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
  const authFetch = createAuthFetch({ baseUrl: BASE!, store, onSessionExpired: () => {} });
  const client = createClient<paths>({ baseUrl: BASE, fetch: authFetch });
  const sent = await client.POST('/api/v1/auth/send-otp', { body: { phone } });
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
  return { client, store, authFetch, userId: tokens.data!.user_id };
}

const randomPhone = () => `+9197${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

run('companion mode against a live backend', () => {
  jest.setTimeout(30_000);

  it('applies, is approved, lists, adds availability and answers a request', async () => {
    const applicant = await signIn(randomPhone());
    const admin = await signIn('+919000000003');
    // Own customer (not the seeded one): avoids the OTP resend cooldown with the other e2e suite.
    const customer = await signIn(randomPhone());
    await customer.client.POST('/api/v1/dev/users/{user_id}/verify-customer', {
      params: { path: { user_id: customer.userId } },
    });
    const c = applicant.client;

    const rules = (await c.GET('/api/v1/companion-applications/rules')).data!;
    expect(rules.activity_categories.length).toBeGreaterThan(0);

    // Fresh application: the wizard starts at About you.
    let app = (await c.POST('/api/v1/companion-applications')).data!;
    expect(app.approval_status).toBe('DRAFT');
    expect(firstIncompleteStep(app.missing)).toBe('about');

    // Contact details are refused with a problem for the bio field.
    const content = {
      display_name: 'E2E Asha',
      bio: 'Friendly local who enjoys coffee, long walks in the old city and museums.',
      city: 'Jaipur',
      languages: ['Hindi', 'English'],
      interests: ['books'],
      activities: ['food_coffee'],
      photo_refs: ['placeholder/e2e-1.jpg'],
    };
    const bad = await c.PUT('/api/v1/companion-applications/me/content', {
      body: { ...content, bio: `${content.bio} Call me on 9876543210` },
    });
    expect(bad.response.status).toBe(400);
    const problems = (bad.error as unknown as { details: { problems: string[] } }).details.problems;
    expect(problems.some((p) => p.startsWith('bio:'))).toBe(true);

    app = (await c.PUT('/api/v1/companion-applications/me/content', { body: content })).data!;
    app = (
      await c.PUT('/api/v1/companion-applications/me/location', {
        body: { lat: 26.9124, lng: 75.7873 },
      })
    ).data!;
    expect(firstIncompleteStep(app.missing)).toBe('policies');
    for (const key of missingConsents(app.missing)) {
      app = (await c.POST('/api/v1/companion-applications/me/consents', { body: { keys: [key] } }))
        .data!;
    }
    expect(firstIncompleteStep(app.missing)).toBe('identity');
    await c.POST('/api/v1/dev/users/{user_id}/verify-companion-identity', {
      params: { path: { user_id: applicant.userId } },
    });
    app = (await c.GET('/api/v1/companion-applications/me')).data!;
    expect(app.missing).toEqual([]);
    app = (await c.POST('/api/v1/companion-applications/me/submit')).data!;
    expect(app.approval_status).toBe('SUBMITTED');

    // Seeded admin approves (Swagger step); the role arrives with the next token.
    const decided = await admin.client.POST(
      '/api/v1/admin/companion-applications/{user_id}/decision',
      {
        params: { path: { user_id: applicant.userId } },
        body: { decision: 'APPROVED', notes: '' },
      },
    );
    expect(decided.error).toBeUndefined();
    expect(rolesFromAccessToken((await applicant.store.load())!.accessToken)).not.toContain(
      'companion',
    );
    await applicant.authFetch.refresh();
    expect(rolesFromAccessToken((await applicant.store.load())!.accessToken)).toContain(
      'companion',
    );

    // Listing (price out of range first) and an availability window tomorrow 10:00-18:00 IST.
    const tooCheap = await c.POST('/api/v1/companions/me/listings', {
      body: {
        category: 'food_coffee',
        title: 'E2E coffee',
        description: '',
        inclusions: [],
        exclusions: [],
        listing_type: 'HOURLY',
        hourly_rate_paise: rules.min_hourly_rate_paise - 100,
      },
    });
    expect(tooCheap.response.status).toBe(400);
    const listing = (
      await c.POST('/api/v1/companions/me/listings', {
        body: {
          category: 'food_coffee',
          title: 'E2E coffee',
          description: '',
          inclusions: [],
          exclusions: [],
          listing_type: 'HOURLY',
          hourly_rate_paise: 50_000,
        },
      })
    ).data!;
    const tomorrow = istDayKey(Date.now() + 86_400_000);
    const w = windowRange(tomorrow, '10:00', '18:00');
    const window = await c.POST('/api/v1/companions/me/availability', {
      body: { start_at: w.start_at, end_at: w.end_at },
    });
    expect(window.error).toBeUndefined();
    const overlap = await c.POST('/api/v1/companions/me/availability', {
      body: { start_at: w.start_at, end_at: w.end_at },
    });
    expect(overlap.response.status).toBe(409);

    // Customer requests; the companion view carries customer summary and earning.
    const created = await customer.client.POST('/api/v1/bookings', {
      body: {
        companion_id: applicant.userId,
        listing_id: listing.id,
        start_at: `${tomorrow}T12:00:00+05:30`,
        duration_minutes: 120,
        meeting_point: { label: 'E2E cafe', lat: 26.91, lng: 75.79 },
      },
    });
    expect(created.error).toBeUndefined();
    const id = created.data!.id;
    const list = (await c.GET('/api/v1/companions/me/bookings')).data!;
    const mine = list.find((b) => b.id === id)!;
    expect(mine.status).toBe('REQUESTED');
    expect(mine.customer.verified).toBe(true);
    expect(mine.earning.gross_paise).toBe(100_000);
    expect(mine.earning.net_paise + mine.earning.commission_paise).toBe(100_000);

    // Accept, customer pays (dev); deleting the window is refused while the booking holds it.
    await c.POST('/api/v1/bookings/{booking_id}/accept', { params: { path: { booking_id: id } } });
    await customer.client.POST('/api/v1/dev/bookings/{booking_id}/simulate-payment', {
      params: { path: { booking_id: id } },
    });
    const removed = await c.DELETE('/api/v1/companions/me/availability/{window_id}', {
      params: { path: { window_id: window.data!.id } },
    });
    expect(removed.response.status).toBe(409);

    // Too early to check in: the backend says so.
    const early = await c.POST('/api/v1/bookings/{booking_id}/check-in', {
      params: { path: { booking_id: id } },
      body: { code: '0000' },
    });
    expect(early.response.status).toBe(403);

    const payouts = (await c.GET('/api/v1/companions/me/payouts')).data!;
    expect(payouts.items).toEqual([]);

    // Clean up.
    await customer.client.POST('/api/v1/bookings/{booking_id}/cancel', {
      params: { path: { booking_id: id } },
      body: { reason: 'e2e cleanup' },
    });
  });
});
