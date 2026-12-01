/**
 * Money arrives from the backend as integer paise. This file only FORMATS amounts; the app never
 * calculates prices.
 */

/** Indian digit grouping: 1234567 -> "12,34,567". */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/**
 * Format paise as rupees: 50000 -> "₹500", 12345678 -> "₹1,23,456.78".
 * Whole-rupee amounts drop the ".00".
 */
export function formatPaise(paise: number): string {
  if (!Number.isFinite(paise) || !Number.isInteger(paise)) {
    throw new Error(`formatPaise expects integer paise, got ${paise}`);
  }
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const fraction = abs % 100;
  const frac = fraction === 0 ? '' : `.${String(fraction).padStart(2, '0')}`;
  return `${sign}₹${groupIndian(String(rupees))}${frac}`;
}

/** Whole rupees typed by the user (e.g. a price filter) -> paise for the API. */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
