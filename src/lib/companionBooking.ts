/**
 * Companion view of a booking. Statuses, earnings and the check-in / no-show times all come from
 * the backend (GET /companions/me/bookings); this file maps them to words and decides which
 * buttons to OFFER. The server still validates every action and the app shows its message.
 */
import { ApiError } from '@/api/errors';
import type { components } from '@/api/schema';

import type { BookingStatus, StatusTone } from './bookingStatus';

export type CompanionBooking = components['schemas']['CompanionBooking'];

export const COMPANION_STATUS_LABEL: Record<BookingStatus, string> = {
  REQUESTED: 'New request',
  ACCEPTED_AWAITING_PAYMENT: 'Waiting for payment',
  CONFIRMED: 'Confirmed',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  REJECTED: 'You declined',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  NO_SHOW_REPORTED: 'No-show reported',
  DISPUTED: 'Issue under review',
  UNDER_REVIEW: 'Safety review',
};

export const COMPANION_STATUS_TONE: Record<BookingStatus, StatusTone> = {
  REQUESTED: 'warning',
  ACCEPTED_AWAITING_PAYMENT: 'info',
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

export const COMPANION_STATUS_HELP: Record<BookingStatus, string> = {
  REQUESTED: 'Accept or decline before the deadline, or the request expires.',
  ACCEPTED_AWAITING_PAYMENT:
    'You accepted. The customer has a short time to pay; the booking is confirmed once they do.',
  CONFIRMED:
    'Paid and confirmed. When you meet, ask the customer for the start code on their phone.',
  IN_PROGRESS: 'Checked in. Mark the meetup complete when you are done, or raise an issue.',
  COMPLETED: 'This meetup is complete. Your payout is shown under Earnings.',
  REJECTED: 'You declined this request. The customer was not charged.',
  EXPIRED: 'This request expired before it was accepted or paid.',
  CANCELLED: 'This booking was cancelled.',
  NO_SHOW_REPORTED: 'A no-show was reported. Our team will review it and decide the outcome.',
  DISPUTED: 'An issue was raised. Our team will review it; the payout waits for their decision.',
  UNDER_REVIEW: 'This booking was ended for safety. Our safety team will contact you.',
};

/** Requests to answer (most urgent first) and upcoming confirmed or active bookings (soonest first). */
export function groupCompanionBookings(list: readonly CompanionBooking[]): {
  requests: CompanionBooking[];
  upcoming: CompanionBooking[];
} {
  const requests = list
    .filter((b) => b.status === 'REQUESTED')
    .sort((a, b) => Date.parse(a.response_deadline) - Date.parse(b.response_deadline));
  const upcoming = list
    .filter((b) =>
      (['ACCEPTED_AWAITING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'] as BookingStatus[]).includes(
        b.status,
      ),
    )
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at));
  return { requests, upcoming };
}

/** The deadline the companion should see counting down, if any. */
export function companionDeadline(
  b: Pick<CompanionBooking, 'status' | 'response_deadline' | 'payment_deadline'>,
): { label: string; at: string } | null {
  if (b.status === 'REQUESTED') return { label: 'Respond within', at: b.response_deadline };
  if (b.status === 'ACCEPTED_AWAITING_PAYMENT' && b.payment_deadline) {
    return { label: 'Customer pays within', at: b.payment_deadline };
  }
  return null;
}

export type CompanionAction =
  | 'accept'
  | 'decline'
  | 'enterStartCode'
  | 'markComplete'
  | 'reportNoShow'
  | 'raiseIssue'
  | 'endEarlyForSafety';

type ActionInput = Pick<
  CompanionBooking,
  'status' | 'check_in_opens_at' | 'no_show_opens_at' | 'end_at' | 'you_confirmed_completion'
>;

/**
 * Companion actions to offer, in display order. Mirrors the backend rules ("When" in OpenAPI):
 *  accept / decline: REQUESTED · check-in: CONFIRMED from `check_in_opens_at` until `end_at` ·
 *  no-show: CONFIRMED from `no_show_opens_at` · complete / issue: IN_PROGRESS ·
 *  end early for safety: always while the booking is active (CONFIRMED or IN_PROGRESS).
 * Times come from the backend; `now` only decides when to start showing a button.
 */
export function companionActions(b: ActionInput, now: number = Date.now()): CompanionAction[] {
  switch (b.status) {
    case 'REQUESTED':
      return ['accept', 'decline'];
    case 'CONFIRMED': {
      const actions: CompanionAction[] = [];
      if (now >= Date.parse(b.check_in_opens_at) && now <= Date.parse(b.end_at)) {
        actions.push('enterStartCode');
      }
      actions.push('endEarlyForSafety');
      if (now >= Date.parse(b.no_show_opens_at)) actions.push('reportNoShow');
      return actions;
    }
    case 'IN_PROGRESS':
      return b.you_confirmed_completion
        ? ['endEarlyForSafety', 'raiseIssue']
        : ['markComplete', 'endEarlyForSafety', 'raiseIssue'];
    default:
      return [];
  }
}

/** What to tell a confirmed booking's companion while a button is not offered yet. */
export function upcomingWindows(
  b: Pick<CompanionBooking, 'status' | 'check_in_opens_at' | 'no_show_opens_at'>,
  now: number = Date.now(),
): { checkInOpensAt: string | null; noShowOpensAt: string | null } {
  if (b.status !== 'CONFIRMED') return { checkInOpensAt: null, noShowOpensAt: null };
  return {
    checkInOpensAt: now < Date.parse(b.check_in_opens_at) ? b.check_in_opens_at : null,
    noShowOpensAt: now < Date.parse(b.no_show_opens_at) ? b.no_show_opens_at : null,
  };
}

// ---------------------------------------------------------------- start code

export const START_CODE_LENGTH = 4;

/** Keep digits only, at most 4 (typing, paste, autofill). */
export function sanitizeStartCode(input: string): string {
  return input.replace(/\D/g, '').slice(0, START_CODE_LENGTH);
}

export function isCompleteStartCode(code: string): boolean {
  return new RegExp(`^\\d{${START_CODE_LENGTH}}$`).test(code);
}

/**
 * The inline message for a failed check-in, from the backend error:
 *  400 VALIDATION_ERROR + details.attempts_left · 429 RATE_LIMITED (locked) · 403 / 409 message.
 */
export function checkInErrorMessage(error: unknown): {
  message: string;
  attemptsLeft: number | null;
  locked: boolean;
} {
  if (!(error instanceof ApiError)) {
    return { message: 'Could not check in. Try again.', attemptsLeft: null, locked: false };
  }
  if (error.code === 'RATE_LIMITED') {
    return { message: error.message, attemptsLeft: 0, locked: true };
  }
  const left = error.details.attempts_left;
  if (typeof left === 'number') {
    const tries = left === 1 ? '1 attempt left' : `${left} attempts left`;
    return {
      message: `${error.message.replace(/\.$/, '')}. ${tries}.`,
      attemptsLeft: left,
      locked: left <= 0,
    };
  }
  return { message: error.message, attemptsLeft: null, locked: false };
}
