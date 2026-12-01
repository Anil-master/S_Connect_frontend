import {
  formatClock,
  rangeForDays,
  segmentOnDay,
  timeOptions,
  weekDays,
  windowRange,
} from '../calendar';

// 2026-12-01 20:00 UTC = 2 Dec 01:30 IST: "today" in IST is already the 2nd.
const NOW = Date.parse('2026-12-01T20:00:00Z');

describe('calendar helpers', () => {
  it('builds IST weeks starting today', () => {
    expect(weekDays(0, NOW)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
    ]);
    expect(weekDays(1, NOW)[0]).toBe('2026-12-09');
  });

  it('offers half-hour times and formats them', () => {
    const t = timeOptions();
    expect(t).toHaveLength(48);
    expect(t[0]).toBe('00:00');
    expect(t[21]).toBe('10:30');
    expect(formatClock('00:30')).toBe('12:30 am');
    expect(formatClock('14:00')).toBe('2:00 pm');
  });

  it('sends windows as IST ISO times, rolling an earlier end to the next day', () => {
    expect(windowRange('2026-12-03', '10:00', '20:00')).toEqual({
      start_at: '2026-12-03T10:00:00+05:30',
      end_at: '2026-12-03T20:00:00+05:30',
      overnight: false,
    });
    expect(windowRange('2026-12-31', '18:00', '01:00')).toEqual({
      start_at: '2026-12-31T18:00:00+05:30',
      end_at: '2027-01-01T01:00:00+05:30',
      overnight: true,
    });
  });

  it('places a time range on a 24 h day track (IST)', () => {
    // 10:00-16:00 IST
    expect(segmentOnDay('2026-12-03T04:30:00Z', '2026-12-03T10:30:00Z', '2026-12-03')).toEqual({
      left: 10 / 24,
      width: 6 / 24,
    });
    // A window that crosses midnight shows on both days.
    const start = '2026-12-03T18:00:00+05:30';
    const end = '2026-12-04T02:00:00+05:30';
    expect(segmentOnDay(start, end, '2026-12-03')).toEqual({ left: 18 / 24, width: 6 / 24 });
    expect(segmentOnDay(start, end, '2026-12-04')).toEqual({ left: 0, width: 2 / 24 });
    expect(segmentOnDay(start, end, '2026-12-05')).toBeNull();
  });

  it('asks the backend for exactly the shown days', () => {
    expect(rangeForDays(weekDays(0, NOW))).toEqual({
      start: '2026-12-02T00:00:00+05:30',
      end: '2026-12-09T00:00:00+05:30',
    });
  });
});
