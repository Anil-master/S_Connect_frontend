import { ApiError } from '@/api/errors';

import type { BookingStatus } from '../bookingStatus';
import {
  checkInErrorMessage,
  companionActions,
  companionDeadline,
  groupCompanionBookings,
  isCompleteStartCode,
  sanitizeStartCode,
  upcomingWindows,
  type CompanionBooking,
} from '../companionBooking';

const START = Date.parse('2026-12-03T05:30:00Z'); // 11:00 IST
const min = (n: number) => n * 60_000;

function booking(status: BookingStatus, over: Partial<CompanionBooking> = {}): CompanionBooking {
  return {
    id: `b-${status}`,
    status,
    customer_id: 'cust',
    companion_id: 'comp',
    category: 'food_coffee',
    listing_title: 'Coffee',
    start_at: new Date(START).toISOString(),
    end_at: new Date(START + min(120)).toISOString(),
    duration_minutes: 120,
    meeting_point: { label: 'Cafe', lat: 26.9, lng: 75.8 },
    amount_paise: 100_000,
    inclusions: [],
    exclusions: [],
    response_deadline: new Date(START - min(600)).toISOString(),
    payment_deadline: null,
    checked_in_at: null,
    auto_complete_at: null,
    note: null,
    customer: { display_name: 'Ravi', verified: true, completed_bookings: 2 },
    earning: { gross_paise: 100_000, commission_paise: 20_000, net_paise: 80_000 },
    check_in_opens_at: new Date(START - min(15)).toISOString(),
    no_show_opens_at: new Date(START + min(20)).toISOString(),
    check_in_attempts_left: 5,
    you_confirmed_completion: false,
    customer_confirmed_completion: false,
    ...over,
  };
}

describe('companionActions (what the companion can do per status)', () => {
  it('offers accept and decline for a new request', () => {
    expect(companionActions(booking('REQUESTED'), START - min(600))).toEqual(['accept', 'decline']);
  });

  it('offers nothing while waiting for the customer to pay', () => {
    expect(companionActions(booking('ACCEPTED_AWAITING_PAYMENT'), START - min(60))).toEqual([]);
  });

  it('confirmed, before check-in opens: only end early for safety', () => {
    expect(companionActions(booking('CONFIRMED'), START - min(16))).toEqual(['endEarlyForSafety']);
  });

  it('confirmed, from 15 minutes before start: enter start code (big button first)', () => {
    expect(companionActions(booking('CONFIRMED'), START - min(15))).toEqual([
      'enterStartCode',
      'endEarlyForSafety',
    ]);
    expect(companionActions(booking('CONFIRMED'), START + min(19))).toEqual([
      'enterStartCode',
      'endEarlyForSafety',
    ]);
  });

  it('confirmed, after the no-show grace period: report no-show too', () => {
    expect(companionActions(booking('CONFIRMED'), START + min(20))).toEqual([
      'enterStartCode',
      'endEarlyForSafety',
      'reportNoShow',
    ]);
  });

  it('confirmed, after the end time: no check-in, still safety and no-show', () => {
    expect(companionActions(booking('CONFIRMED'), START + min(121))).toEqual([
      'endEarlyForSafety',
      'reportNoShow',
    ]);
  });

  it('in progress: mark complete, end early (always visible) and raise issue', () => {
    expect(companionActions(booking('IN_PROGRESS'), START + min(30))).toEqual([
      'markComplete',
      'endEarlyForSafety',
      'raiseIssue',
    ]);
  });

  it('in progress after I confirmed: no second Mark complete', () => {
    const b = booking('IN_PROGRESS', { you_confirmed_completion: true });
    expect(companionActions(b, START + min(130))).toEqual(['endEarlyForSafety', 'raiseIssue']);
  });

  it.each<BookingStatus>([
    'COMPLETED',
    'REJECTED',
    'EXPIRED',
    'CANCELLED',
    'NO_SHOW_REPORTED',
    'DISPUTED',
    'UNDER_REVIEW',
  ])('%s: no actions', (status) => {
    expect(companionActions(booking(status), START)).toEqual([]);
  });

  it('end early for safety is offered in every active status at any time', () => {
    for (const now of [START - min(600), START - min(1), START, START + min(500)]) {
      expect(companionActions(booking('CONFIRMED'), now)).toContain('endEarlyForSafety');
      expect(companionActions(booking('IN_PROGRESS'), now)).toContain('endEarlyForSafety');
    }
  });

  it('tells when check-in and no-show open while they are not offered yet', () => {
    const b = booking('CONFIRMED');
    expect(upcomingWindows(b, START - min(30))).toEqual({
      checkInOpensAt: b.check_in_opens_at,
      noShowOpensAt: b.no_show_opens_at,
    });
    expect(upcomingWindows(b, START)).toEqual({
      checkInOpensAt: null,
      noShowOpensAt: b.no_show_opens_at,
    });
    expect(upcomingWindows(booking('IN_PROGRESS'), START)).toEqual({
      checkInOpensAt: null,
      noShowOpensAt: null,
    });
  });
});

describe('requests list', () => {
  it('splits requests (most urgent first) from upcoming bookings (soonest first)', () => {
    const r1 = booking('REQUESTED', { id: 'r1', response_deadline: '2026-12-02T10:00:00Z' });
    const r2 = booking('REQUESTED', { id: 'r2', response_deadline: '2026-12-02T08:00:00Z' });
    const c1 = booking('CONFIRMED', { id: 'c1', start_at: '2026-12-05T05:30:00Z' });
    const p1 = booking('ACCEPTED_AWAITING_PAYMENT', { id: 'p1', start_at: '2026-12-04T05:30:00Z' });
    const done = booking('COMPLETED', { id: 'done' });
    const { requests, upcoming } = groupCompanionBookings([r1, c1, done, r2, p1]);
    expect(requests.map((b) => b.id)).toEqual(['r2', 'r1']);
    expect(upcoming.map((b) => b.id)).toEqual(['p1', 'c1']);
  });

  it('counts down to the response deadline, then the payment deadline', () => {
    const r = booking('REQUESTED');
    expect(companionDeadline(r)).toEqual({ label: 'Respond within', at: r.response_deadline });
    const p = booking('ACCEPTED_AWAITING_PAYMENT', { payment_deadline: '2026-12-02T09:00:00Z' });
    expect(companionDeadline(p)).toEqual({
      label: 'Customer pays within',
      at: '2026-12-02T09:00:00Z',
    });
    expect(companionDeadline(booking('CONFIRMED'))).toBeNull();
  });
});

describe('start code input', () => {
  it('keeps at most 4 digits from typing, paste or autofill', () => {
    expect(sanitizeStartCode('12')).toBe('12');
    expect(sanitizeStartCode('4 8-2a1')).toBe('4821');
    expect(sanitizeStartCode('482193')).toBe('4821');
    expect(sanitizeStartCode('abcd')).toBe('');
  });

  it('is complete only with exactly 4 digits', () => {
    expect(isCompleteStartCode('4821')).toBe(true);
    expect(isCompleteStartCode('482')).toBe(false);
    expect(isCompleteStartCode('48a1')).toBe(false);
  });

  it('shows attempts left from the backend error', () => {
    const wrong = new ApiError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Incorrect start code',
      details: { attempts_left: 3 },
    });
    expect(checkInErrorMessage(wrong)).toEqual({
      message: 'Incorrect start code. 3 attempts left.',
      attemptsLeft: 3,
      locked: false,
    });
    const last = new ApiError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Incorrect start code',
      details: { attempts_left: 1 },
    });
    expect(checkInErrorMessage(last).message).toBe('Incorrect start code. 1 attempt left.');
    const none = new ApiError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Incorrect start code',
      details: { attempts_left: 0 },
    });
    expect(checkInErrorMessage(none).locked).toBe(true);
  });

  it('locks on RATE_LIMITED and passes other backend messages through', () => {
    const locked = new ApiError(429, {
      code: 'RATE_LIMITED',
      message: 'Too many wrong codes. Contact support to check in',
      details: {},
    });
    expect(checkInErrorMessage(locked)).toEqual({
      message: 'Too many wrong codes. Contact support to check in',
      attemptsLeft: 0,
      locked: true,
    });
    const closed = new ApiError(403, {
      code: 'FORBIDDEN',
      message: 'Check-in is not open for this booking right now',
      details: {},
    });
    expect(checkInErrorMessage(closed)).toEqual({
      message: 'Check-in is not open for this booking right now',
      attemptsLeft: null,
      locked: false,
    });
  });
});
