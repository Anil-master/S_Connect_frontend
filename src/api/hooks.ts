/**
 * React Query hooks over the generated client. Request/response types all come from schema.d.ts.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { toIstIso } from '@/lib/time';

import { api, unwrap } from './client';
import type { components, operations } from './schema';

export type Schemas = components['schemas'];
export type Booking = Schemas['Booking'];
export type BookingRequest = Schemas['BookingRequest'];
export type SearchParams = NonNullable<operations['searchCompanions']['parameters']['query']>;

export const keys = {
  verification: ['verification'] as const,
  search: (p: SearchParams) => ['search', p] as const,
  companion: (id: string) => ['companion', id] as const,
  availability: (id: string, days: number) => ['availability', id, days] as const,
  bookings: ['bookings'] as const,
  booking: (id: string) => ['booking', id] as const,
  startCode: (id: string) => ['startCode', id] as const,
};

// ---------------------------------------------------------------- auth

export function useSendOtp() {
  return useMutation({
    mutationFn: (phone: string) => unwrap(api.POST('/api/v1/auth/send-otp', { body: { phone } })),
  });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: (body: Schemas['VerifyOtpRequest']) =>
      unwrap(api.POST('/api/v1/auth/verify-otp', { body })),
  });
}

/** Dev only: read the OTP the fake SMS provider recorded. */
export function fetchDevOtp(phone: string) {
  return unwrap(api.GET('/api/v1/dev/otp/{phone}', { params: { path: { phone } } }));
}

// ---------------------------------------------------------------- verification

export function useVerification(enabled = true) {
  return useQuery({
    queryKey: keys.verification,
    queryFn: () => unwrap(api.GET('/api/v1/users/me/verification')),
    enabled,
  });
}

export function useStartVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/users/me/verification')),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.verification }),
  });
}

export function useDevVerifyCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      unwrap(
        api.POST('/api/v1/dev/users/{user_id}/verify-customer', {
          params: { path: { user_id: userId } },
        }),
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.verification }),
  });
}

// ---------------------------------------------------------------- discovery

export function useCompanionSearch(params: SearchParams | null) {
  return useInfiniteQuery({
    queryKey: keys.search(params ?? {}),
    enabled: params !== null,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      unwrap(
        api.GET('/api/v1/companions/search', {
          params: { query: { ...params, cursor: pageParam, limit: 20 } },
        }),
      ),
    getNextPageParam: (last) => last.next_cursor ?? undefined,
  });
}

/** `silent`: a 404 is an expected answer (e.g. my own paused profile), shown inline. */
export function useCompanion(id: string, opts?: { silent?: boolean }) {
  return useQuery({
    queryKey: keys.companion(id),
    meta: opts?.silent ? { silentError: true } : undefined,
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/companions/{companion_id}', { params: { path: { companion_id: id } } }),
      ),
  });
}

/** Free slots for the next `days` days from now (IST, ISO 8601 with +05:30). */
export function useAvailability(id: string, days = 7) {
  return useQuery({
    queryKey: keys.availability(id, days),
    queryFn: () => {
      const now = Date.now();
      return unwrap(
        api.GET('/api/v1/companions/{companion_id}/availability', {
          params: {
            path: { companion_id: id },
            query: { start: toIstIso(now), end: toIstIso(now + days * 86_400_000) },
          },
        }),
      );
    },
  });
}

// ---------------------------------------------------------------- bookings

export function useMyBookings(userId: string | undefined) {
  return useQuery({
    queryKey: keys.bookings,
    enabled: !!userId,
    queryFn: () => unwrap(api.GET('/api/v1/bookings', { params: { query: { limit: 100 } } })),
    // Customer mode: only bookings where I am the customer (companion mode has its own list).
    select: (list) => list.filter((b) => b.customer_id === userId),
  });
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: keys.booking(id),
    queryFn: () =>
      unwrap(api.GET('/api/v1/bookings/{booking_id}', { params: { path: { booking_id: id } } })),
    refetchInterval: 30_000, // statuses change on the server (accept, sweeper expiry, check-in)
  });
}

function storeBooking(qc: QueryClient, booking: Booking) {
  qc.setQueryData(keys.booking(booking.id), booking);
  void qc.invalidateQueries({ queryKey: keys.bookings });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BookingRequest) => unwrap(api.POST('/api/v1/bookings', { body })),
    onSuccess: (b) => {
      storeBooking(qc, b);
      void qc.invalidateQueries({ queryKey: ['availability', b.companion_id] });
    },
  });
}

/** Shown on demand; 403 (too early) / 409 are expected answers, rendered inline, not toasted. */
export function useStartCode(id: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.startCode(id),
    enabled,
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/bookings/{booking_id}/start-code', {
          params: { path: { booking_id: id } },
        }),
      ),
    meta: { silentError: true },
    staleTime: 60_000,
  });
}

export type BookingMutation =
  | { kind: 'complete' }
  | { kind: 'noShow'; reason?: string }
  | { kind: 'dispute'; reason: string }
  | { kind: 'endEarly'; reason?: string }
  | { kind: 'cancel'; reason?: string }
  | { kind: 'devSimulatePayment' };

async function runBookingMutation(id: string, m: BookingMutation): Promise<Booking> {
  const path = { booking_id: id };
  switch (m.kind) {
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
    case 'cancel':
      return unwrap(
        api.POST('/api/v1/bookings/{booking_id}/cancel', {
          params: { path },
          body: { reason: m.reason || null },
        }),
      );
    case 'devSimulatePayment': {
      await unwrap(
        api.POST('/api/v1/dev/bookings/{booking_id}/simulate-payment', { params: { path } }),
      );
      // The response only carries the new status; read the full booking back.
      return unwrap(api.GET('/api/v1/bookings/{booking_id}', { params: { path } }));
    }
  }
}

export function useBookingMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (m: BookingMutation) => runBookingMutation(id, m),
    onSuccess: (b) => {
      storeBooking(qc, b);
      void qc.invalidateQueries({ queryKey: keys.startCode(id) });
    },
  });
}

/** Opens the server-side checkout order (real Razorpay checkout needs an Expo dev build). */
export function useCreateOrder(id: string) {
  return useMutation({
    mutationFn: () =>
      unwrap(api.POST('/api/v1/payments/create-order', { params: { query: { booking_id: id } } })),
  });
}
