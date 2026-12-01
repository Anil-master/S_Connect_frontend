/**
 * React Query hooks for companion mode (application, bookings as companion, calendar, listings,
 * earnings, settings). Types come from schema.d.ts; every rule is enforced by the backend.
 */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { toast } from '@/components/Toast';

import { api, unwrap } from './client';
import { keys as customerKeys, type Schemas } from './hooks';

export type Application = Schemas['CompanionApplication'];
export type ProfileContent = Schemas['ProfileContentUpdate'];
export type CompanionRules = Schemas['CompanionRules'];
export type CompanionBooking = Schemas['CompanionBooking'];
export type Listing = Schemas['Listing'];
export type ListingInput = Schemas['ListingCreate'];
export type AvailabilityWindow = Schemas['AvailabilityWindow'];
export type CompanionEarnings = Schemas['CompanionEarnings'];
export type RequestSettings = Schemas['RequestSettingsUpdate'];

export const companionKeys = {
  rules: ['companion', 'rules'] as const,
  application: ['companion', 'application'] as const,
  bookings: ['companion', 'bookings'] as const,
  booking: (id: string) => ['companion', 'booking', id] as const,
  listings: ['companion', 'listings'] as const,
  windows: (start: string, end: string) => ['companion', 'windows', start, end] as const,
  payouts: ['companion', 'payouts'] as const,
};

// ---------------------------------------------------------------- rules and application

/** Categories, limits, price range and policy texts in force (GET /companion-applications/rules). */
export function useCompanionRules() {
  return useQuery({
    queryKey: companionKeys.rules,
    queryFn: () => unwrap(api.GET('/api/v1/companion-applications/rules')),
    staleTime: 10 * 60_000,
  });
}

/** My application or profile. The backend creates a DRAFT on first call. */
export function useApplication(enabled = true) {
  return useQuery({
    queryKey: companionKeys.application,
    queryFn: () => unwrap(api.GET('/api/v1/companion-applications/me')),
    enabled,
  });
}

function storeApplication(qc: QueryClient, app: Application) {
  qc.setQueryData(companionKeys.application, app);
}

/**
 * Save profile content. Errors are rendered next to the fields (details.problems), so the global
 * toast is skipped for them.
 */
export function useUpdateContent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProfileContent) =>
      unwrap(api.PUT('/api/v1/companion-applications/me/content', { body })),
    onSuccess: (app) => storeApplication(qc, app),
    meta: { silentError: true },
  });
}

export function useSetLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { lat: number; lng: number }) =>
      unwrap(api.PUT('/api/v1/companion-applications/me/location', { body })),
    onSuccess: (app) => storeApplication(qc, app),
  });
}

export function useAcceptConsent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) =>
      unwrap(api.POST('/api/v1/companion-applications/me/consents', { body: { keys: [key] } })),
    onSuccess: (app) => storeApplication(qc, app),
  });
}

/** Submit; 400 (missing / problems) is shown on the review screen, not as a toast. */
export function useSubmitApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/companion-applications/me/submit')),
    onSuccess: (app) => storeApplication(qc, app),
    meta: { silentError: true },
  });
}

/** Dev only: stands in for the companion KYC (ID + selfie) webhook. */
export function useDevPassIdentity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      unwrap(
        api.POST('/api/v1/dev/users/{user_id}/verify-companion-identity', {
          params: { path: { user_id: userId } },
        }),
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: companionKeys.application }),
  });
}

// ---------------------------------------------------------------- profile settings

export function usePauseResume() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: 'pause' | 'resume') =>
      unwrap(
        action === 'pause'
          ? api.POST('/api/v1/companions/me/pause')
          : api.POST('/api/v1/companions/me/resume'),
      ),
    onSuccess: (app) => storeApplication(qc, app),
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RequestSettings) =>
      unwrap(api.PUT('/api/v1/companions/me/settings', { body })),
    onSuccess: (app) => storeApplication(qc, app),
  });
}

// ---------------------------------------------------------------- bookings (companion view)

export function useCompanionBookings(enabled = true) {
  return useQuery({
    queryKey: companionKeys.bookings,
    queryFn: () =>
      unwrap(api.GET('/api/v1/companions/me/bookings', { params: { query: { limit: 200 } } })),
    enabled,
    refetchInterval: 30_000, // new requests, payments and expiries happen on the server
  });
}

export function useCompanionBooking(id: string) {
  return useQuery({
    queryKey: companionKeys.booking(id),
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/companions/me/bookings/{booking_id}', {
          params: { path: { booking_id: id } },
        }),
      ),
    refetchInterval: 30_000,
  });
}

export type CompanionMutation =
  | { kind: 'accept' }
  | { kind: 'decline'; reason?: string }
  | { kind: 'checkIn'; code: string }
  | { kind: 'complete' }
  | { kind: 'noShow'; reason?: string }
  | { kind: 'dispute'; reason: string }
  | { kind: 'endEarly'; reason?: string };

function runCompanionMutation(id: string, m: CompanionMutation) {
  const path = { booking_id: id };
  switch (m.kind) {
    case 'accept':
      return unwrap(api.POST('/api/v1/bookings/{booking_id}/accept', { params: { path } }));
    case 'decline':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/reject', {
          params: { path },
          body: { reason: m.reason || null },
        }),
      );
    case 'checkIn':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/check-in', {
          params: { path },
          body: { code: m.code },
        }),
      );
    case 'complete':
      return unwrap(api.POST('/api/v1/bookings/{booking_id}/complete', { params: { path } }));
    case 'noShow':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/no-show', {
          params: { path },
          body: { reason: m.reason || null },
        }),
      );
    case 'dispute':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/disputes', {
          params: { path },
          body: { reason: m.reason },
        }),
      );
    case 'endEarly':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/end-early', {
          params: { path },
          body: { reason: m.reason || null },
        }),
      );
  }
}

/**
 * Booking actions as the companion. The action endpoints return the plain booking, so the
 * companion view (earning, customer summary, flags) is read back from the server afterwards.
 * Check-in errors are rendered inline (attempts left), so they skip the toast.
 */
export function useCompanionBookingAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (m: CompanionMutation) => runCompanionMutation(id, m),
    onSuccess: () => invalidateCompanionBookings(qc, id),
    onError: (e, m) => {
      // A wrong code changes the attempts left; other refusals are shown as the usual toast.
      if (m.kind === 'checkIn') void qc.invalidateQueries({ queryKey: companionKeys.booking(id) });
      else toast.fromError(e);
    },
    meta: { silentError: true },
  });
}

export function invalidateCompanionBookings(qc: QueryClient, id?: string) {
  void qc.invalidateQueries({ queryKey: companionKeys.bookings });
  void qc.invalidateQueries({ queryKey: companionKeys.payouts });
  void qc.invalidateQueries({ queryKey: customerKeys.bookings });
  if (id) void qc.invalidateQueries({ queryKey: companionKeys.booking(id) });
}

// ---------------------------------------------------------------- listings

export function useMyListings() {
  return useQuery({
    queryKey: companionKeys.listings,
    queryFn: () => unwrap(api.GET('/api/v1/companions/me/listings')),
  });
}

/** Create (id undefined) or replace a listing. Errors are shown in the form (silent). */
export function useSaveListing(id: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ListingInput) =>
      id
        ? unwrap(
            api.PUT('/api/v1/companions/me/listings/{listing_id}', {
              params: { path: { listing_id: id } },
              body,
            }),
          )
        : unwrap(api.POST('/api/v1/companions/me/listings', { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: companionKeys.listings }),
    meta: { silentError: true },
  });
}

export function useSetListingActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      unwrap(
        api.PATCH('/api/v1/companions/me/listings/{listing_id}', {
          params: { path: { listing_id: id } },
          body: { active },
        }),
      ),
    onSuccess: (listing) => {
      qc.setQueryData<Listing[]>(companionKeys.listings, (old) =>
        old?.map((l) => (l.id === listing.id ? listing : l)),
      );
    },
  });
}

// ---------------------------------------------------------------- availability

export function useMyWindows(range: { start: string; end: string }) {
  return useQuery({
    queryKey: companionKeys.windows(range.start, range.end),
    queryFn: () =>
      unwrap(api.GET('/api/v1/companions/me/availability', { params: { query: range } })),
  });
}

/** Add a window; 400/409 messages are shown in the form (silent). */
export function useAddWindow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { start_at: string; end_at: string }) =>
      unwrap(api.POST('/api/v1/companions/me/availability', { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['companion', 'windows'] }),
    meta: { silentError: true },
  });
}

/** Remove a window; the 409 "booking inside" message is shown in the dialog (silent). */
export function useRemoveWindow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (windowId: string) =>
      unwrap(
        api.DELETE('/api/v1/companions/me/availability/{window_id}', {
          params: { path: { window_id: windowId } },
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['companion', 'windows'] }),
    meta: { silentError: true },
  });
}

// ---------------------------------------------------------------- earnings

export function usePayouts() {
  return useQuery({
    queryKey: companionKeys.payouts,
    queryFn: () =>
      unwrap(api.GET('/api/v1/companions/me/payouts', { params: { query: { limit: 200 } } })),
  });
}
