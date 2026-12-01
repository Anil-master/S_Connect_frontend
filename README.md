# Companion – mobile app (Expo: customer + companion mode)

React Native app for the Social Companionship & Experience Booking Platform. It talks to
[`../companion-backend`](../companion-backend), which is the source of truth for every rule, price,
status and permission. The app never computes prices or decides a status. It shows what the API
returns and offers actions; the server validates each one and the app shows the server's message.

**Stack:** Expo SDK 58 · TypeScript (strict) · Expo Router · openapi-typescript + openapi-fetch ·
TanStack Query · react-hook-form + zod · expo-secure-store · expo-location · react-native-maps.

## Install

```bash
cd companion-mobile
npm install
cp .env.example .env        # then set EXPO_PUBLIC_API_URL (see below)
```

`.env` (only `EXPO_PUBLIC_*` values reach the app; restart `npx expo start` after changing them):

| Variable                     | Meaning                                                                                                                                                                                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`        | Backend base URL **without** `/api/v1`. Web / iOS simulator: `http://localhost:8000`. **Real phone: your Mac's LAN IP**, e.g. `http://192.168.1.5:8000`. On a phone, `localhost` means the phone itself. Find the IP with `ipconfig getifaddr en0`. |
| `EXPO_PUBLIC_SHOW_DEV_TOOLS` | `true` shows the yellow dashed **Dev:** buttons (fill OTP, mark verified, simulate payment). They only appear in development builds (`__DEV__`), never in production bundles.                                                                       |
| `EXPO_PUBLIC_DEFAULT_CITY`   | City pre-filled on Discover (`Jaipur` matches the demo seed).                                                                                                                                                                                       |

## Run the backend for the app

The app needs the backend in **seeded in-memory mode** with dev tools, listening on all interfaces
so a phone on the same Wi-Fi can reach it:

```bash
cd companion-backend
STORAGE_BACKEND=memory SEED_DEMO_DATA=true uv run uvicorn app.api.main:app --reload --host 0.0.0.0 --port 8000
```

Without `STORAGE_BACKEND=memory` the backend uses MongoDB, and every data call returns
`INTERNAL_ERROR` unless Mongo is running (`docker compose up -d mongo redis`). Memory mode resets all
data (and ids) on every restart or `--reload`.

## Run on your phone (Expo Go)

1. Install **Expo Go** from the App Store / Play Store. The phone and the Mac must be on the same Wi-Fi.
2. In `.env` set `EXPO_PUBLIC_API_URL=http://<your-mac-LAN-IP>:8000`.
3. `npx expo start` and scan the QR code (iOS: Camera app, Android: Expo Go).
4. If the app shows "Could not reach the server": check the IP, that uvicorn runs with
   `--host 0.0.0.0`, and that the macOS firewall allows incoming connections for Python.

Everything in Phase 1 and Phase 2 runs in Expo Go (no new native modules), including maps (react-native-maps ships with Expo Go) and
location. Real Razorpay checkout will need an **Expo dev build** (`npx expo run:ios|android` or
`eas build --profile development`), because its SDK is native code that Expo Go does not include.

## Run on the web

```bash
npx expo start --web          # http://localhost:8081
```

The backend allows the Expo web origin through CORS **only when `APP_ENV != production`**
(`CORS_DEV_ORIGINS` in the backend `.env`). Differences on web: tokens are kept in `localStorage`
(expo-secure-store has no web support, so this is for development only), and the meeting-place map
is replaced by "Companion's area" / "My location" buttons.

## Regenerate API types

The request and response types are generated from the backend's OpenAPI schema. Do not write them
by hand.

```bash
npm run api:generate          # reads http://localhost:8000/api/v1/openapi.json -> src/api/schema.d.ts
OPENAPI_URL=http://192.168.1.5:8000/api/v1/openapi.json npm run api:generate   # other host
```

Then run `npm run typecheck`. Any screen that no longer matches the API fails to compile.

Note: `openapi-typescript` 7.x declares a TypeScript 5 peer and Expo 58 ships TypeScript 6, so
`package.json` has an `overrides` entry that points its peer at the project's TypeScript. Generation
and the generated file are covered by `npm run typecheck`.

## Checks and tests

```bash
npm run check                 # tsc --noEmit + expo lint (ESLint + Prettier) + prettier --check + jest
npm test                      # unit tests only
E2E_API_URL=http://localhost:8000 npm run test:e2e   # optional: full API flow against a running seeded backend
```

Unit tests (jest-expo + React Native Testing Library):

| File                                                   | Covers                                                                                                                                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/__tests__/money.test.ts`                      | paise -> ₹ with Indian grouping (₹1,23,456.78), integer-only                                                                                                                                           |
| `src/lib/__tests__/time.test.ts`                       | Asia/Kolkata display across UTC midnight, `+05:30` ISO output, countdowns                                                                                                                              |
| `src/auth/__tests__/authFetch.test.ts`                 | refresh on 401 then one retry (same body), rotated tokens saved, one shared refresh for concurrent 401s, logout on refresh failure, no refresh for a wrong OTP                                         |
| `src/lib/__tests__/bookingStatus.test.ts`              | actions per status, labels, Upcoming/Past grouping, deadlines, timeline                                                                                                                                |
| `src/components/__tests__/BookingActionBar.test.tsx`   | the rendered buttons per status, dev button gating, safety stop placement                                                                                                                              |
| `src/lib/__tests__/slots.test.ts`                      | start times / durations offered from the backend's free slots                                                                                                                                          |
| `src/lib/__tests__/applicationWizard.test.ts`          | wizard steps from the backend `missing` list: step per item, first incomplete step, progress, consents, content problems per field                                                                     |
| `src/lib/__tests__/companionBooking.test.ts`           | companion actions per status and time (check-in from `check_in_opens_at`, no-show after `no_show_opens_at`, safety always while active), request grouping, start code input and attempts-left messages |
| `src/components/__tests__/CompanionActionBar.test.tsx` | the rendered companion buttons per status                                                                                                                                                              |
| `src/components/__tests__/StartCodeInput.test.tsx`     | 4-box start code input keeps 4 digits, no SMS autofill                                                                                                                                                 |
| `src/lib/__tests__/calendar.test.ts`                   | IST weeks, window request bodies (overnight), 24 h day track layout                                                                                                                                    |
| `src/lib/__tests__/formErrors.test.ts`                 | backend errors (`problems`, `fields`) shown next to form fields                                                                                                                                        |
| `src/auth/__tests__/jwt.test.ts`                       | roles read from the access token (display only)                                                                                                                                                        |
| `e2e/companion-flow.e2e.test.ts`                       | apply → content problem → consents → dev identity → submit → admin approves → role after refresh → listing (range check) → window (overlap 409) → request with earning → accept → window delete 409    |
| `e2e/api-flow.e2e.test.ts`                             | sign-in, forced token refresh, search, profile, slots, request, companion accept, order, dev payment, start-code window, cancel                                                                        |

## Test accounts (seeded backend)

| Phone           | Who                                                            | Use                                                               |
| --------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- |
| `+919000000001` | Verified customer                                              | Sign in to the app with `9000000001`                              |
| `+919000000002` | Companion "Meera", ₹500/h coffee listing, free 10:00–20:00 IST | Sign in with `9000000002`, Profile → **Switch to companion mode** |
| `+919000000003` | super_admin                                                    | Staff actions in Swagger (approving applications)                 |

Sign in with any other number to see the unverified flow; use **Dev: mark verified** on the
Verification screen. OTP: tap **Dev: fill dev OTP** (calls `GET /dev/otp/{phone}`). With
`BYPASS_OTP=true` in the backend `.env` the code is always `123456`.

## Companion mode (Phase 2)

- **Switching:** Profile shows **Become a companion** (opens the application, or its status if you
  already applied) or, once your access token carries the `companion` role, **Switch to companion
  mode**. Companion mode has its own tabs: Requests, Calendar, Listings, Earnings, Profile. The last
  mode is kept in secure storage and the app reopens in it. The role is read from the access token
  for display only; the server checks it on every request. After approval, **Switch to companion
  mode** on the status screen refreshes the token so the new role arrives at once.
- **Application wizard** (`/apply`): About you → Activities → Photos → Approximate area → Policies →
  Identity check → Review & submit. The progress bar, the "Still needed" hints and where the wizard
  opens all come from the backend `missing` list. Categories, text limits, price range, policy
  texts and the ~1 km grid size come from `GET /companion-applications/rules`. Content problems
  (contact details, prohibited services) are shown under the field they belong to. Photos are
  placeholder references until upload exists. **Dev: pass identity check** stands in for KYC.
- **After submit** (`/apply/status`): SUBMITTED, MORE_INFO_REQUIRED (review notes + back to the first
  step still missing, or Review when nothing is missing), REJECTED, APPROVED. Editing a live profile
  (companion Profile → Edit profile) shows **Changes are waiting for review** until staff approve.
- **Requests:** customer first name, verified badge, completed bookings, activity, time, meeting
  area, price and **You earn** (net from the backend), response countdown, Accept / Decline (optional
  reason). Upcoming bookings below.
- **Booking detail:** status timeline; **Enter start code** appears from `check_in_opens_at` (a big
  4-digit screen showing attempts left from the backend); Mark complete; Report no-show from
  `no_show_opens_at`; Raise issue; End early for safety while CONFIRMED or IN_PROGRESS.
- **Calendar:** week view (availability and bookings on a 24 h track), add a window (day, from,
  until; backend messages shown in the sheet), remove a window (the backend's 409 is shown if a
  booking is inside it).
- **Listings:** active toggle; hourly or package form, categories from the approved profile, allowed
  range from the backend; price changes never affect existing bookings.
- **Earnings:** paid / not paid totals and each payout with gross, commission, net and status
  (On hold + reason, Eligible, Processing, Paid, Failed), from `GET /companions/me/payouts`.
- **Profile:** pause / resume, minimum completed bookings, location sharing required, view public
  profile as customers see it, switch to customer mode.

### Manual test: customer and companion on two devices

Use two phones, or a phone and Expo web (`npx expo start --web`) in one browser profile each
(web keeps one session per browser profile). Backend: seeded in-memory mode as above.

1. **Customer** (device A): sign in with `9000000001`.
2. **Companion** (device B): sign in with `9000000002` (Meera) → Profile → **Switch to companion
   mode**. In **Calendar**, check there is availability (the seed adds 10:00–20:00 IST for 7 days),
   or add a window.
3. **A:** Discover → Meera → Request booking (any free time) → send.
4. **B:** Requests → the request appears (pull to refresh) with the customer, price and **You earn**
   (₹500/h for 2 h: price ₹1,000, you earn ₹800) → **Accept**.
5. **A:** My bookings → the booking → **Dev: simulate payment** → Confirmed.
6. The start code opens 15 minutes before the start and bookings start at least 3 hours ahead, so
   wait until then (or for a quick run, book the earliest slot and come back). **A:** **Show start
   code**. **B:** booking → **Enter start code** → type the code → Check in → In progress. A wrong
   code shows the attempts left.
7. **A** and **B:** **Mark complete** → Completed.
8. **B:** Earnings → the payout: gross ₹1,000, commission ₹200, net ₹800, **Eligible**. In Swagger,
   `POST /dev/run-sweepers` sends eligible payouts → pull to refresh → **Processing**.

**Becoming a companion** (new number): sign in with any other number → Profile → **Become a
companion** → complete the steps (use **Dev: pass identity check**) → Submit. Then approve as the
seeded admin in Swagger: sign in with `+919000000003`, Authorize, `GET /admin/companion-applications`
→ `POST /admin/companion-applications/{user_id}/decision` with `{"decision": "APPROVED"}` (or
`MORE_INFO_REQUIRED` with notes to see the "update my application" path). Back in the app, pull to
refresh the status screen → **Switch to companion mode**. Create a listing and add availability
before customers can book.

## How it is organised

```
src/
  app/                 Expo Router screens (file = route)
    (auth)/            welcome, phone, otp
    (tabs)/            customer tabs: discover, bookings, profile
    apply/             companion application wizard, status, one policy per screen
    companion/(tabs)/  companion tabs: requests, calendar, listings, earnings, profile
    companion/...      booking/[id], check-in/[id] (start code), listing/[id], public-profile
    companions/[id]    public profile + 7-day free slots
    book/[companionId] booking request form; book/summary/[id] = price from the API response
    bookings/[id]      detail: status timeline + status-dependent actions
    verification.tsx
  api/                 schema.d.ts (generated), client (openapi-fetch), hooks (React Query), errors
  auth/                token store (SecureStore / web fallback), refresh-on-401 fetch wrapper, session
  components/          UI kit (Button, Card, Toast, ConfirmSheet, OtpInput, MapPicker(.web)...)
  lib/                 money, time (IST), bookingStatus (labels + actions), slots, config,
                       applicationWizard, companionBooking, calendar, payouts, formErrors
  theme/theme.ts       all colours (light + dark), spacing, radii, typography
```

- **Errors:** every non-2xx becomes `ApiError` with the backend's `{code, message, details}` and is
  shown in one toast style (message plus code). Expected answers, such as "start code not open yet",
  are shown inline with `details` (for example `available_from`).
- **Tokens:** access and refresh tokens are kept in expo-secure-store. On a 401 the client calls
  `/auth/refresh` once, with concurrent requests sharing one refresh because the backend rotates
  refresh tokens and treats reuse as theft. It retries the request once. If the refresh fails, the
  session is cleared and the app returns to sign-in.
- **Money and time:** amounts are integer paise, formatted with `formatPaise`. Times are shown in IST
  and sent as ISO 8601 with `+05:30`.

## Known gaps (need backend support)

| Gap                                                                  | What the app does now                                                                                                                                                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No refund preview before cancelling                                  | Shows the cancellation rule text (from the cancel endpoint's documentation). The server calculates the actual refund. A `GET /bookings/{id}/cancellation-quote` endpoint would let the app show the exact amount. |
| Duration limits and activity list are not in the API (customer side) | The picker mirrors `policy.py` (60–480 min, 30-min steps) and the activity slugs. The server still validates. A `GET /config/public` endpoint would remove the copy.                                              |
| Booking response lacks "I confirmed completion"                      | The app remembers it for the session after **Mark complete**.                                                                                                                                                     |
| No per-booking status history (only `/dev/.../events`)               | The timeline is inferred from the status and timestamps.                                                                                                                                                          |
| No `GET /users/me`                                                   | The phone number is stored from sign-in.                                                                                                                                                                          |
| Razorpay checkout                                                    | **Pay** creates the server order. Checkout needs a dev build (later). In dev, use **Dev: simulate payment**.                                                                                                      |
| Photos                                                               | Initials placeholder until photo upload exists. The companion wizard stores placeholder references (`placeholder/<user>/<time>.jpg`).                                                                             |
| Companion identity check (KYC SDK)                                   | Explained in the wizard; **Dev: pass identity check** calls `POST /dev/users/{id}/verify-companion-identity`.                                                                                                     |
| No admin app                                                         | Approve applications and profile edits in Swagger as the seeded admin.                                                                                                                                            |
| Customer names                                                       | The backend has no endpoint to set a name yet, so companions see "Customer" plus the verified badge and completed bookings.                                                                                       |
| Companion cancellation                                               | The backend allows a companion to cancel (full refund to the customer); companion mode does not offer it yet.                                                                                                     |
