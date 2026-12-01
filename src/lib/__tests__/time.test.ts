import {
  formatCountdown,
  formatDuration,
  formatIstDate,
  formatIstDayLabel,
  formatIstRange,
  formatIstTime,
  istDayKey,
  nextIstDays,
  toIstIso,
} from '../time';

// 2026-12-01 20:00 UTC = 2026-12-02 01:30 IST (crosses midnight: good edge case)
const LATE_UTC = '2026-12-01T20:00:00Z';
const NOW = '2026-12-01T06:00:00Z'; // 11:30 IST, Tue 1 Dec

describe('IST display', () => {
  it('shows backend UTC times in Asia/Kolkata', () => {
    expect(formatIstTime('2026-12-01T08:30:00Z')).toBe('2:00 pm');
    expect(formatIstTime('2026-12-01T18:30:00Z')).toBe('12:00 am');
    expect(formatIstTime('2026-12-01T06:30:00Z')).toBe('12:00 pm');
    expect(formatIstTime(LATE_UTC)).toBe('1:30 am');
  });

  it('uses the IST calendar day, not the UTC one', () => {
    expect(istDayKey(LATE_UTC)).toBe('2026-12-02');
    expect(formatIstDate(LATE_UTC, NOW)).toBe('Wed, 2 Dec');
  });

  it('adds the year only when it is not the current one', () => {
    expect(formatIstDate('2027-01-05T06:00:00Z', NOW)).toBe('Tue, 5 Jan 2027');
  });

  it('formats a range', () => {
    expect(formatIstRange('2026-12-01T08:30:00Z', '2026-12-01T10:30:00Z', NOW)).toBe(
      'Tue, 1 Dec · 2:00 pm – 4:00 pm',
    );
  });

  it('labels today and tomorrow', () => {
    expect(formatIstDayLabel('2026-12-01', NOW)).toBe('Today');
    expect(formatIstDayLabel('2026-12-02', NOW)).toBe('Tomorrow');
    expect(formatIstDayLabel('2026-12-03', NOW)).toBe('Thu, 3 Dec');
  });

  it('lists the next IST days starting today', () => {
    expect(nextIstDays(3, LATE_UTC)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04']);
  });
});

describe('sending times', () => {
  it('serialises as ISO 8601 with +05:30', () => {
    expect(toIstIso('2026-12-01T08:30:00Z')).toBe('2026-12-01T14:00:00+05:30');
    expect(toIstIso(LATE_UTC)).toBe('2026-12-02T01:30:00+05:30');
  });

  it('round-trips to the same instant', () => {
    const iso = toIstIso(LATE_UTC);
    expect(new Date(iso).toISOString()).toBe(new Date(LATE_UTC).toISOString());
  });
});

describe('durations and countdowns', () => {
  it('formats durations', () => {
    expect(formatDuration(30)).toBe('30 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(150)).toBe('2 h 30 min');
  });

  it('counts down to a deadline and returns null once passed', () => {
    const now = Date.parse(NOW);
    expect(formatCountdown(now + (2 * 3600 + 5 * 60) * 1000, now)).toBe('2 h 05 min');
    expect(formatCountdown(now + (4 * 60 + 9) * 1000, now)).toBe('4 min 09 s');
    expect(formatCountdown(now + 26 * 3600 * 1000, now)).toBe('1 d 2 h');
    expect(formatCountdown(now, now)).toBeNull();
    expect(formatCountdown(now - 1000, now)).toBeNull();
  });
});
