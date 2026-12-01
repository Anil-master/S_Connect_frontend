/**
 * Presentation of backend booking statuses. The backend decides every status and every rule; this
 * file only maps a status to words, colours and which buttons to OFFER. The server still validates
 * each action and its time windows (e.g. no-show opens 20 min after start) and the app shows its
 * error message when an action is not allowed yet.
 */
import type { components } from '@/api/schema';

export type Booking = components['schemas']['Booking'];
export type BookingStatus = components['schemas']['BookingStatus'];
export type StatusTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent';

export const STATUS_LABEL: Record<BookingStatus, string> = {
  REQUESTED: 'Requested',
  ACCEPTED_AWAITING_PAYMENT: 'Awaiting your payment',
  CONFIRMED: 'Confirmed',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  REJECTED: 'Declined by companion',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  NO_SHOW_REPORTED: 'No-show reported',
  DISPUTED: 'Issue under review',
  UNDER_REVIEW: 'Safety review',
};

export const STATUS_TONE: Record<BookingStatus, StatusTone> = {
  REQUESTED: 'info',
  ACCEPTED_AWAITING_PAYMENT: 'warning',
  CONFIRMED: 'success',
  IN_PROGRESS: 'accent',
  COMPLETED: 'neutral',
  REJECTED: 'neutral',
  EXPIRED: 'neutral',
  CANCELLED: 'neutral',
  NO_SHOW_REPORTED: 'danger',
  DISPUTED: 'danger',
  UNDER_REVIEW: 'danger',
};

/** One-line explanation shown under the status on the detail screen. */
export const STATUS_HELP: Record<BookingStatus, string> = {
  REQUESTED: 'Your request was sent. The companion has until the deadline to accept or decline.',
  ACCEPTED_AWAITING_PAYMENT:
    'The companion accepted. Pay before the deadline to confirm, or the request expires.',
  CONFIRMED: 'Paid and confirmed. Your start code opens 15 minutes before the start time.',
  IN_PROGRESS: 'Checked in. Confirm completion when you are done, or raise an issue.',
  COMPLETED: 'This meetup is complete. Thank you!',
  REJECTED: 'The companion could not take this request. Nothing was charged.',
  EXPIRED: 'This request expired before it was accepted or paid. Any payment is refunded.',
  CANCELLED: 'This booking was cancelled. Any refund is processed automatically.',
  NO_SHOW_REPORTED: 'A no-show was reported. Our team will review and decide on any refund.',
  DISPUTED: 'You raised an issue. Our team will review it and contact you.',
  UNDER_REVIEW:
    'This booking was ended for safety. Our safety team will review it and contact you.',
};

/** Statuses that are still happening or still need someone to act. */
const OPEN: readonly BookingStatus[] = [
  'REQUESTED',
  'ACCEPTED_AWAITING_PAYMENT',
  'CONFIRMED',
  'IN_PROGRESS',
  'NO_SHOW_REPORTED',
  'DISPUTED',
  'UNDER_REVIEW',
];

export function isUpcoming(b: Pick<Booking, 'status'>): boolean {
  return OPEN.includes(b.status);
}

/** Split into Upcoming (soonest first) and Past (most recent first). */
export function groupBookings(bookings: readonly Booking[]): {
  upcoming: Booking[];
  past: Booking[];
} {
  const upcoming = bookings
    .filter(isUpcoming)
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at));
  const past = bookings
    .filter((b) => !isUpcoming(b))
    .sort((a, b) => Date.parse(b.start_at) - Date.parse(a.start_at));
  return { upcoming, past };
}

/** The deadline the customer should see counting down, if any. */
export function activeDeadline(
  b: Pick<Booking, 'status' | 'response_deadline' | 'payment_deadline'>,
): { label: string; at: string } | null {
  if (b.status === 'REQUESTED')
    return { label: 'Companion replies within', at: b.response_deadline };
  if (b.status === 'ACCEPTED_AWAITING_PAYMENT' && b.payment_deadline) {
    return { label: 'Pay within', at: b.payment_deadline };
  }
  return null;
}

export type BookingAction =
  | 'pay'
  | 'devSimulatePayment'
  | 'showStartCode'
  | 'markComplete'
  | 'reportNoShow'
  | 'raiseIssue'
  | 'endEarlyForSafety'
  | 'cancel';

/**
 * Customer actions to offer for a status, in display order. Mirrors the "When" line of each
 * endpoint in the backend OpenAPI:
 *  cancel: REQUESTED, ACCEPTED_AWAITING_PAYMENT, CONFIRMED · pay: ACCEPTED_AWAITING_PAYMENT ·
 *  start code / no-show: CONFIRMED · complete / dispute: IN_PROGRESS ·
 *  end early: CONFIRMED, IN_PROGRESS.
 */
export function bookingActions(
  status: BookingStatus,
  opts: { devTools: boolean },
): BookingAction[] {
  switch (status) {
    case 'REQUESTED':
      return ['cancel'];
    case 'ACCEPTED_AWAITING_PAYMENT':
      return opts.devTools ? ['pay', 'devSimulatePayment', 'cancel'] : ['pay', 'cancel'];
    case 'CONFIRMED':
      return ['showStartCode', 'endEarlyForSafety', 'reportNoShow', 'cancel'];
    case 'IN_PROGRESS':
      return ['markComplete', 'endEarlyForSafety', 'raiseIssue'];
    default:
      return [];
  }
}

/** Lifecycle steps for the timeline; off-path outcomes are appended as the final step. */
const HAPPY_PATH: readonly BookingStatus[] = [
  'REQUESTED',
  'ACCEPTED_AWAITING_PAYMENT',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
];
const STEP_LABEL: Partial<Record<BookingStatus, string>> = {
  REQUESTED: 'Requested',
  ACCEPTED_AWAITING_PAYMENT: 'Accepted',
  CONFIRMED: 'Paid & confirmed',
  IN_PROGRESS: 'Checked in',
  COMPLETED: 'Completed',
};

export type TimelineStep = {
  key: string;
  label: string;
  state: 'done' | 'current' | 'upcoming' | 'stopped';
};

/**
 * Where the booking is on its lifecycle. The API does not expose the per-status history, so
 * steps before the current one are shown as done and an off-path outcome (cancelled, expired,
 * review...) is shown as a stop after the last step the booking is known to have passed.
 */
export function bookingTimeline(b: Pick<Booking, 'status' | 'checked_in_at' | 'payment_deadline'>) {
  const idx = HAPPY_PATH.indexOf(b.status);
  if (idx >= 0) {
    return HAPPY_PATH.map<TimelineStep>((s, i) => ({
      key: s,
      label: STEP_LABEL[s] ?? s,
      state: i < idx ? 'done' : i === idx ? (s === 'COMPLETED' ? 'done' : 'current') : 'upcoming',
    }));
  }
  // Off the happy path: infer the last step reached from what the booking carries.
  let reached = 0; // REQUESTED
  if (b.payment_deadline) reached = 1; // accepted
  if (b.status === 'NO_SHOW_REPORTED') reached = 2; // only possible once confirmed
  if (b.checked_in_at || b.status === 'DISPUTED') reached = 3;
  const steps = HAPPY_PATH.slice(0, reached + 1).map<TimelineStep>((s) => ({
    key: s,
    label: STEP_LABEL[s] ?? s,
    state: 'done',
  }));
  steps.push({ key: b.status, label: STATUS_LABEL[b.status], state: 'stopped' });
  return steps;
}

/**
 * Customer cancellation rule, worded from the backend's POST /bookings/{id}/cancel documentation.
 * The API has no refund preview yet, so this is shown as the rule; the server computes the actual
 * refund when the booking is cancelled.
 */
export const CANCELLATION_POLICY_TEXT =
  'Cancel 24 hours or more before the start for a full refund, 12 to 24 hours before for a 50% ' +
  'refund, and under 12 hours before for no refund. Refunds go back to your original payment ' +
  'method automatically.';

/** Activity slugs from the backend -> readable labels. Unknown slugs are title-cased. */
export const ACTIVITY_LABEL: Record<string, string> = {
  food_coffee: 'Food & coffee',
  walk_park: 'Walks & parks',
  movie: 'Movies',
  shopping: 'Shopping',
  sports_fitness: 'Sports & fitness',
  museum_culture: 'Museums & culture',
  events_concerts: 'Events & concerts',
  city_tour: 'City tours',
  games_hobbies: 'Games & hobbies',
};

export function activityLabel(slug: string): string {
  return ACTIVITY_LABEL[slug] ?? slug.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}
