/**
 * Companion application wizard. The backend decides what is complete: its `missing` list (from
 * GET /companion-applications/me) drives which steps are done, where the user lands, and the
 * progress bar. This file only maps backend items to wizard steps; it never decides completeness.
 *
 * Backend `missing` items: display_name · "bio (at least N characters)" · city · activities ·
 * photos · approximate_location · consent:<key> · identity_verification
 */
import type { components } from '@/api/schema';

export type ApprovalStatus = components['schemas']['ApprovalStatus'];

export const STEPS = [
  'about',
  'activities',
  'photos',
  'area',
  'policies',
  'identity',
  'review',
] as const;
export type StepKey = (typeof STEPS)[number];

/** Steps that collect something (everything except the final review). */
export const INPUT_STEPS = STEPS.filter((s): s is Exclude<StepKey, 'review'> => s !== 'review');

/** Steps a live (approved or paused) companion can edit; the edits go to staff review. */
export const LIVE_EDIT_STEPS: readonly StepKey[] = ['about', 'activities', 'photos', 'area'];

export const STEP_TITLE: Record<StepKey, string> = {
  about: 'About you',
  activities: 'Activities',
  photos: 'Photos',
  area: 'Approximate area',
  policies: 'Policies',
  identity: 'Identity check',
  review: 'Review & submit',
};

/** The field a missing item belongs to (for messages next to the field), e.g. "bio". */
export function missingField(item: string): string {
  return item.split(/[\s:(]/)[0] ?? item;
}

/** Which step fixes a backend `missing` item. Unknown items land on review (shown as text). */
export function stepForMissing(item: string): StepKey {
  const field = missingField(item);
  switch (field) {
    case 'display_name':
    case 'bio':
    case 'city':
      return 'about';
    case 'activities':
      return 'activities';
    case 'photos':
      return 'photos';
    case 'approximate_location':
      return 'area';
    case 'consent':
      return 'policies';
    case 'identity_verification':
      return 'identity';
    default:
      return 'review';
  }
}

/**
 * A backend `missing` item in plain words, e.g. "consent:payout_terms" -> "Accept: Payout terms".
 * `consentTitles` comes from the backend rules; unknown items are shown as the backend sent them.
 */
export function missingLabel(item: string, consentTitles: Record<string, string> = {}): string {
  if (item.startsWith('consent:')) {
    const key = item.slice('consent:'.length);
    return `Accept: ${consentTitles[key] ?? key.replace(/_/g, ' ')}`;
  }
  const fixed: Record<string, string> = {
    display_name: 'Display name',
    city: 'City',
    activities: 'At least one activity',
    photos: 'At least one photo',
    approximate_location: 'Approximate area',
    identity_verification: 'Identity check',
  };
  if (fixed[item]) return fixed[item];
  const text = item.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Steps that still have at least one missing item. */
export function incompleteSteps(missing: readonly string[]): Set<StepKey> {
  return new Set(missing.map(stepForMissing));
}

export function isStepComplete(step: StepKey, missing: readonly string[]): boolean {
  if (step === 'review') return missing.length === 0;
  return !incompleteSteps(missing).has(step);
}

/**
 * Where to send the applicant: the first step with something missing, else review. This is also
 * the "right step" after MORE_INFO_REQUIRED: when nothing is missing, the reviewer's note is about
 * something the backend cannot check (e.g. photo quality), so review shows the note and every
 * section with an Edit link.
 */
export function firstIncompleteStep(missing: readonly string[]): StepKey {
  const open = incompleteSteps(missing);
  return INPUT_STEPS.find((s) => open.has(s)) ?? 'review';
}

/** Share of input steps the backend reports as complete, 0..1 (drives the progress bar). */
export function progress(missing: readonly string[]): number {
  const open = incompleteSteps(missing);
  const done = INPUT_STEPS.filter((s) => !open.has(s)).length;
  return done / INPUT_STEPS.length;
}

/** Consent keys the backend still needs, from items like "consent:payout_terms". */
export function missingConsents(missing: readonly string[]): string[] {
  return missing.filter((m) => m.startsWith('consent:')).map((m) => m.slice('consent:'.length));
}

export function nextStep(current: StepKey, steps: readonly StepKey[] = STEPS): StepKey | null {
  const i = steps.indexOf(current);
  return i >= 0 && i < steps.length - 1 ? (steps[i + 1] ?? null) : null;
}

export function previousStep(current: StepKey, steps: readonly StepKey[] = STEPS): StepKey | null {
  const i = steps.indexOf(current);
  return i > 0 ? (steps[i - 1] ?? null) : null;
}

export function isStepKey(value: unknown): value is StepKey {
  return typeof value === 'string' && (STEPS as readonly string[]).includes(value);
}

/** Statuses in which the application itself (not a live profile) can be edited. */
export function isEditableApplication(status: ApprovalStatus): boolean {
  return status === 'DRAFT' || status === 'MORE_INFO_REQUIRED';
}

export function isLiveProfile(status: ApprovalStatus): boolean {
  return status === 'APPROVED' || status === 'PAUSED';
}

/**
 * Backend content problems ("bio: remove contact or payment details (phone)") grouped by field so
 * they can be shown next to it. `interests[2]` -> `interests`; problems without a field -> `_`.
 */
export function problemsByField(problems: readonly string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const p of problems) {
    const m = /^([a-z_]+)(?:\[\d+\])?(?:\/[a-z_]+(?:\[\d+\])?)?:\s*(.+)$/i.exec(p);
    const field = m?.[1] ?? '_';
    const text = m?.[2] ?? p;
    (out[field] ??= []).push(text.charAt(0).toUpperCase() + text.slice(1));
  }
  return out;
}

export const STATUS_COPY: Record<
  ApprovalStatus,
  { label: string; tone: 'info' | 'warning' | 'success' | 'danger' | 'neutral' }
> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Under review', tone: 'info' },
  MORE_INFO_REQUIRED: { label: 'More information needed', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  REJECTED: { label: 'Not approved', tone: 'danger' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
  PAUSED: { label: 'Paused', tone: 'warning' },
};
