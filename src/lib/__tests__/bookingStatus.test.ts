import {
  activeDeadline,
  bookingActions,
  bookingTimeline,
  groupBookings,
  STATUS_LABEL,
  type Booking,
  type BookingStatus,
} from '../bookingStatus';

const ALL: BookingStatus[] = [
  'REQUESTED',
  'ACCEPTED_AWAITING_PAYMENT',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED',
  'NO_SHOW_REPORTED',
  'DISPUTED',
  'UNDER_REVIEW',
];

describe('bookingActions (what the customer is offered per status)', () => {
  const table: [BookingStatus, ReturnType<typeof bookingActions>][] = [
    ['REQUESTED', ['cancel']],
    ['ACCEPTED_AWAITING_PAYMENT', ['pay', 'cancel']],
    ['CONFIRMED', ['showStartCode', 'endEarlyForSafety', 'reportNoShow', 'cancel']],
    ['IN_PROGRESS', ['markComplete', 'endEarlyForSafety', 'raiseIssue']],
    ['COMPLETED', []],
    ['REJECTED', []],
    ['EXPIRED', []],
    ['CANCELLED', []],
    ['NO_SHOW_REPORTED', []],
    ['DISPUTED', []],
    ['UNDER_REVIEW', []],
  ];
  it.each(table)('%s -> %j', (status, expected) => {
    expect(bookingActions(status, { devTools: false })).toEqual(expected);
  });

  it('adds the dev payment simulator only with dev tools on', () => {
    expect(bookingActions('ACCEPTED_AWAITING_PAYMENT', { devTools: true })).toEqual([
      'pay',
      'devSimulatePayment',
      'cancel',
    ]);
    for (const s of ALL) {
      expect(bookingActions(s, { devTools: false })).not.toContain('devSimulatePayment');
    }
  });

  it('always offers the safety stop while a booking is active, next to the other actions', () => {
    expect(bookingActions('CONFIRMED', { devTools: false })[1]).toBe('endEarlyForSafety');
    expect(bookingActions('IN_PROGRESS', { devTools: false })[1]).toBe('endEarlyForSafety');
  });

  it('only shows the start code when confirmed', () => {
    const withCode = ALL.filter((s) =>
      bookingActions(s, { devTools: true }).includes('showStartCode'),
    );
    expect(withCode).toEqual(['CONFIRMED']);
  });

  it('has a plain-language label for every status', () => {
    for (const s of ALL) expect(STATUS_LABEL[s]).toMatch(/^[A-Z][a-z]/);
    expect(STATUS_LABEL.ACCEPTED_AWAITING_PAYMENT).toBe('Awaiting your payment');
  });
});

function booking(over: Partial<Booking>): Booking {
  return {
    id: 'b',
    status: 'REQUESTED',
    customer_id: 'c',
    companion_id: 'p',
    category: 'food_coffee',
    listing_title: 'Coffee',
    start_at: '2026-12-05T08:30:00Z',
    end_at: '2026-12-05T10:30:00Z',
    duration_minutes: 120,
    meeting_point: { label: 'Cafe', lat: 26.9, lng: 75.8 },
    amount_paise: 100_000,
    inclusions: [],
    exclusions: [],
    response_deadline: '2026-12-01T12:00:00Z',
    payment_deadline: null,
    checked_in_at: null,
    auto_complete_at: null,
    ...over,
  };
}

describe('grouping and deadlines', () => {
  it('splits upcoming (soonest first) from past (latest first)', () => {
    const list = [
      booking({ id: 'later', status: 'CONFIRMED', start_at: '2026-12-09T08:00:00Z' }),
      booking({ id: 'soon', status: 'REQUESTED', start_at: '2026-12-03T08:00:00Z' }),
      booking({ id: 'old', status: 'COMPLETED', start_at: '2026-11-01T08:00:00Z' }),
      booking({ id: 'newer-old', status: 'CANCELLED', start_at: '2026-11-20T08:00:00Z' }),
      booking({ id: 'review', status: 'UNDER_REVIEW', start_at: '2026-11-28T08:00:00Z' }),
    ];
    const { upcoming, past } = groupBookings(list);
    expect(upcoming.map((b) => b.id)).toEqual(['review', 'soon', 'later']);
    expect(past.map((b) => b.id)).toEqual(['newer-old', 'old']);
  });

  it('counts down the response deadline, then the payment deadline', () => {
    expect(activeDeadline(booking({ status: 'REQUESTED' }))).toEqual({
      label: 'Companion replies within',
      at: '2026-12-01T12:00:00Z',
    });
    expect(
      activeDeadline(
        booking({ status: 'ACCEPTED_AWAITING_PAYMENT', payment_deadline: '2026-12-01T12:30:00Z' }),
      ),
    ).toEqual({ label: 'Pay within', at: '2026-12-01T12:30:00Z' });
    expect(activeDeadline(booking({ status: 'CONFIRMED' }))).toBeNull();
  });
});

describe('bookingTimeline', () => {
  it('marks steps before the current one as done', () => {
    const steps = bookingTimeline(booking({ status: 'CONFIRMED' }));
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'current', 'upcoming', 'upcoming']);
  });

  it('shows an off-path outcome as a stop after the last known step', () => {
    const steps = bookingTimeline(
      booking({ status: 'UNDER_REVIEW', payment_deadline: 'x', checked_in_at: 'y' }),
    );
    expect(steps.map((s) => [s.key, s.state])).toEqual([
      ['REQUESTED', 'done'],
      ['ACCEPTED_AWAITING_PAYMENT', 'done'],
      ['CONFIRMED', 'done'],
      ['IN_PROGRESS', 'done'],
      ['UNDER_REVIEW', 'stopped'],
    ]);
  });
});
