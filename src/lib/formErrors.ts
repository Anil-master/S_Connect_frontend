/**
 * Backend errors -> messages next to form fields. The backend reports field problems three ways:
 *  - details.problems: ["bio: remove contact or payment details (phone)"] (content checks)
 *  - details.fields as a list: [{loc: ["body", "title"], msg}] (request validation)
 *  - details.fields as an object: {"price": "min_price_paise is above max_price_paise"}
 * Anything else stays in `message` for a banner above the form.
 */
import { ApiError, errorMessage } from '@/api/errors';

import { problemsByField } from './applicationWizard';

export type FormErrors = { message: string; fields: Record<string, string[]> };

function add(out: Record<string, string[]>, field: string, text: string) {
  (out[field] ??= []).push(text);
}

export function formErrors(error: unknown): FormErrors {
  if (!(error instanceof ApiError)) return { message: errorMessage(error), fields: {} };
  const fields: Record<string, string[]> = {};
  const { problems, fields: raw } = error.details;
  if (Array.isArray(problems)) {
    const grouped = problemsByField(problems.filter((p): p is string => typeof p === 'string'));
    for (const [k, v] of Object.entries(grouped)) for (const t of v) add(fields, k, t);
  }
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== 'object' || item === null) continue;
      const { loc, msg } = item as { loc?: unknown; msg?: unknown };
      const path = Array.isArray(loc) ? loc.filter((p) => typeof p === 'string') : [];
      const field = path[path.length - 1] ?? '_';
      add(fields, String(field), typeof msg === 'string' ? msg : 'Invalid value');
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      add(fields, k, String(v));
    }
  }
  return { message: error.message, fields };
}

/** First message for a field, for TextField's `error` prop. */
export function fieldError(errors: FormErrors | null, field: string): string | undefined {
  return errors?.fields[field]?.join(' ');
}
