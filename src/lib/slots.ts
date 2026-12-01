/**
 * Turn the backend's free slots (GET /companions/{id}/availability) into choices for the booking
 * form. These only limit what the picker OFFERS; POST /bookings re-checks everything on the server.
 */
import type { components } from '@/api/schema';

import { istDayKey } from './time';

export type FreeSlot = components['schemas']['FreeSlot'];
export type Listing = components['schemas']['Listing'];

const STEP_MIN = 30;
const STEP_MS = STEP_MIN * 60_000;

/**
 * Duration limits used to build the picker. The API does not publish them yet; these match the
 * backend's proposed policy (app/core/policy.py: 60-480 min in 30-min steps). The server is
 * authoritative and returns a VALIDATION_ERROR if they ever differ.
 */
export const PICKER_DURATION = { min: 60, max: 8 * 60, step: STEP_MIN } as const;

/** Shortest booking this listing allows (packages have a fixed length). */
export function minDurationFor(listing: Listing): number {
  return listing.listing_type === 'PACKAGE' && listing.package_duration_minutes
    ? listing.package_duration_minutes
    : PICKER_DURATION.min;
}

/** IST day keys that have at least one possible start for this listing. */
export function daysWithSlots(slots: readonly FreeSlot[], listing: Listing): string[] {
  const days = new Set<string>();
  for (const start of allStartTimes(slots, listing)) days.add(istDayKey(start));
  return [...days].sort();
}

function allStartTimes(slots: readonly FreeSlot[], listing: Listing): Date[] {
  const need = minDurationFor(listing) * 60_000;
  const out: Date[] = [];
  for (const slot of slots) {
    const slotStart = Date.parse(slot.start_at);
    const slotEnd = Date.parse(slot.end_at);
    // Round up to the next :00 / :30 (IST is a whole half-hour offset from UTC, so UTC works).
    let t = Math.ceil(slotStart / STEP_MS) * STEP_MS;
    for (; t + need <= slotEnd; t += STEP_MS) out.push(new Date(t));
  }
  return out;
}

/** Start times (30-min steps) on an IST day where at least the minimum duration fits. */
export function startTimesOn(slots: readonly FreeSlot[], listing: Listing, dayKey: string): Date[] {
  return allStartTimes(slots, listing).filter((d) => istDayKey(d) === dayKey);
}

/** Durations (30-min steps) that fit inside the free slot containing `start`. */
export function durationsFor(slots: readonly FreeSlot[], listing: Listing, start: Date): number[] {
  if (listing.listing_type === 'PACKAGE' && listing.package_duration_minutes) {
    return [listing.package_duration_minutes];
  }
  const t = start.getTime();
  const slot = slots.find((s) => Date.parse(s.start_at) <= t && t < Date.parse(s.end_at));
  if (!slot) return [];
  const room = Math.floor((Date.parse(slot.end_at) - t) / 60_000);
  const out: number[] = [];
  for (let m = PICKER_DURATION.min; m <= Math.min(room, PICKER_DURATION.max); m += STEP_MIN) {
    out.push(m);
  }
  return out;
}
