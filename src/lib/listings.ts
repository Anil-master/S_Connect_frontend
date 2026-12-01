import type { components } from '@/api/schema';

import { formatPaise } from './money';
import { formatDuration } from './time';

type Listing = components['schemas']['Listing'];

/** "₹500 per hour" or "₹1,500 for 2 h", from the backend's listing. */
export function listingPrice(l: Listing): string {
  if (l.listing_type === 'PACKAGE' && l.package_price_paise != null) {
    return `${formatPaise(l.package_price_paise)} for ${formatDuration(l.package_duration_minutes ?? 0)}`;
  }
  return l.hourly_rate_paise != null ? `${formatPaise(l.hourly_rate_paise)} per hour` : '';
}

/**
 * Total the customer will pay for `minutes` of this listing, shown BEFORE a request exists (the
 * profile's "₹1,200 total" bar). It mirrors the backend quote (app/modules/bookings/pricing.py:
 * package price, or hourly rate × minutes / 60 rounded half up, with no added fees). The server
 * still prices every booking itself and its amount is what the booking screens show afterwards.
 */
export function previewTotalPaise(l: Listing, minutes: number): number | null {
  if (l.listing_type === 'PACKAGE') return l.package_price_paise ?? null;
  if (l.hourly_rate_paise == null || minutes <= 0) return null;
  return Math.floor((l.hourly_rate_paise * minutes + 30) / 60);
}
