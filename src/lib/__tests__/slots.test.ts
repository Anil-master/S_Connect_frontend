import { daysWithSlots, durationsFor, startTimesOn, type Listing } from '../slots';

const hourly: Listing = {
  id: 'l1',
  companion_id: 'p',
  category: 'food_coffee',
  title: 'Coffee',
  description: '',
  active: true,
  listing_type: 'HOURLY',
  hourly_rate_paise: 50_000,
};
// 14:47–17:00 IST on 1 Dec, and 10:00–12:00 IST on 2 Dec
const slots = [
  { start_at: '2026-12-01T09:17:00Z', end_at: '2026-12-01T11:30:00Z' },
  { start_at: '2026-12-02T04:30:00Z', end_at: '2026-12-02T06:30:00Z' },
];

describe('slot choices', () => {
  it('lists days that can fit the minimum duration', () => {
    expect(daysWithSlots(slots, hourly)).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('offers half-hour starts, rounded up, that leave room for an hour', () => {
    const times = startTimesOn(slots, hourly, '2026-12-01').map((d) => d.toISOString());
    // 15:00, 15:30, 16:00 IST (16:30 would leave only 30 min)
    expect(times).toEqual([
      '2026-12-01T09:30:00.000Z',
      '2026-12-01T10:00:00.000Z',
      '2026-12-01T10:30:00.000Z',
    ]);
  });

  it('offers durations in 30-minute steps that fit the free gap', () => {
    expect(durationsFor(slots, hourly, new Date('2026-12-01T09:30:00Z'))).toEqual([60, 90, 120]);
    expect(durationsFor(slots, hourly, new Date('2026-12-01T10:30:00Z'))).toEqual([60]);
  });

  it('uses the fixed length for packages', () => {
    const pkg: Listing = { ...hourly, listing_type: 'PACKAGE', package_duration_minutes: 120 };
    expect(durationsFor(slots, pkg, new Date('2026-12-02T04:30:00Z'))).toEqual([120]);
    expect(startTimesOn(slots, pkg, '2026-12-01')).toHaveLength(1);
  });
});
