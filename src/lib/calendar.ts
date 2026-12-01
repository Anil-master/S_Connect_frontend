/**
 * Calendar helpers for the companion's week view and the "add availability" form. All in IST.
 * The backend validates every window (future, horizon, length, overlap); these only build the
 * request and lay out what the backend returned.
 */
import { istDayKey, istMidnight, nextIstDays } from './time';

const DAY_MS = 86_400_000;

/** The 7 IST day keys of the week `offset` weeks from today (today is day 0 of week 0). */
export function weekDays(offset: number, now: number = Date.now()): string[] {
  return nextIstDays(7 * (offset + 1), now).slice(7 * offset);
}

/** "00:00", "00:30", ... "23:30" */
export function timeOptions(stepMinutes = 30): string[] {
  const out: string[] = [];
  for (let m = 0; m < 24 * 60; m += stepMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return out;
}

/** "14:30" -> "2:30 pm" */
export function formatClock(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/**
 * Request body for a window on `dayKey` from `start` to `end` (HH:MM, IST). An end at or before
 * the start means the next day (e.g. 18:00 -> 01:00), so night windows can be entered.
 */
export function windowRange(
  dayKey: string,
  start: string,
  end: string,
): { start_at: string; end_at: string; overnight: boolean } {
  const overnight = end <= start;
  const endDay = overnight ? istDayKey(istMidnight(dayKey).getTime() + DAY_MS + 3_600_000) : dayKey;
  return {
    start_at: `${dayKey}T${start}:00+05:30`,
    end_at: `${endDay}T${end}:00+05:30`,
    overnight,
  };
}

/**
 * Where a time range falls on one IST day, as fractions of the day for a 24 h track:
 * { left: 0..1, width: 0..1 }, or null when it does not touch that day.
 */
export function segmentOnDay(
  startIso: string,
  endIso: string,
  dayKey: string,
): { left: number; width: number } | null {
  const dayStart = istMidnight(dayKey).getTime();
  const dayEnd = dayStart + DAY_MS;
  const s = Math.max(Date.parse(startIso), dayStart);
  const e = Math.min(Date.parse(endIso), dayEnd);
  if (e <= s) return null;
  return { left: (s - dayStart) / DAY_MS, width: (e - s) / DAY_MS };
}

/** Range for GET /companions/me/availability covering a list of day keys. */
export function rangeForDays(days: readonly string[]): { start: string; end: string } {
  const first = days[0] ?? istDayKey(Date.now());
  const last = days[days.length - 1] ?? first;
  const end = istDayKey(istMidnight(last).getTime() + DAY_MS + 3_600_000);
  return { start: `${first}T00:00:00+05:30`, end: `${end}T00:00:00+05:30` };
}
