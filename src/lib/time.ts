/**
 * Time helpers. Everything is shown in Asia/Kolkata (IST, UTC+05:30, no daylight saving) and sent
 * to the API as ISO 8601 with an explicit +05:30 offset. IST is a fixed offset, so we convert with
 * arithmetic instead of relying on Intl time-zone support (which varies between JS engines).
 */
export const IST_OFFSET_MINUTES = 330;
const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type DateInput = Date | string | number;

function toDate(input: DateInput): Date {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${String(input)}`);
  return d;
}

/** Wall-clock parts in IST. */
export function istParts(input: DateInput) {
  const shifted = new Date(toDate(input).getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    weekday: shifted.getUTCDay(),
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12-01T14:30:00+05:30" */
export function toIstIso(input: DateInput): string {
  const p = istParts(input);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}+05:30`;
}

/** IST calendar day as "YYYY-MM-DD" (used for the search `available_on` filter and grouping). */
export function istDayKey(input: DateInput): string {
  const p = istParts(input);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Midnight IST of the given day key, as a Date. */
export function istMidnight(dayKey: string): Date {
  return new Date(`${dayKey}T00:00:00+05:30`);
}

/** The next `count` IST day keys starting with today. */
export function nextIstDays(count: number, now: DateInput = new Date()): string[] {
  const start = istMidnight(istDayKey(now)).getTime();
  return Array.from({ length: count }, (_, i) => istDayKey(start + i * 86_400_000 + 3_600_000));
}

/** "2:30 pm" */
export function formatIstTime(input: DateInput): string {
  const { hour, minute } = istParts(input);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${pad(minute)} ${hour < 12 ? 'am' : 'pm'}`;
}

/** "Tue, 1 Dec" (adds the year when it is not the current IST year). */
export function formatIstDate(input: DateInput, now: DateInput = new Date()): string {
  const p = istParts(input);
  const year = p.year === istParts(now).year ? '' : ` ${p.year}`;
  return `${WEEKDAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]}${year}`;
}

/** "Today", "Tomorrow" or "Tue, 1 Dec" for a day key. */
export function formatIstDayLabel(dayKey: string, now: DateInput = new Date()): string {
  const days = nextIstDays(2, now);
  if (dayKey === days[0]) return 'Today';
  if (dayKey === days[1]) return 'Tomorrow';
  return formatIstDate(istMidnight(dayKey).getTime() + 3_600_000, now);
}

/** "Tue, 1 Dec, 2:30 pm" */
export function formatIstDateTime(input: DateInput, now: DateInput = new Date()): string {
  return `${formatIstDate(input, now)}, ${formatIstTime(input)}`;
}

/** "Tue, 1 Dec · 2:00 pm – 4:00 pm" */
export function formatIstRange(start: DateInput, end: DateInput, now: DateInput = new Date()) {
  return `${formatIstDate(start, now)} · ${formatIstTime(start)} – ${formatIstTime(end)}`;
}

/** 90 -> "1 h 30 min", 60 -> "1 h", 30 -> "30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Remaining time until a deadline: "2 h 05 min", "4 min 09 s", or null once passed. */
export function formatCountdown(deadline: DateInput, now: DateInput = new Date()): string | null {
  const ms = toDate(deadline).getTime() - toDate(now).getTime();
  if (ms <= 0) return null;
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${pad(minutes)} min`;
  return `${minutes} min ${pad(seconds)} s`;
}
