import type { components } from '@/api/schema';

import { previewTotalPaise } from '../listings';

type Listing = components['schemas']['Listing'];

const hourly = { listing_type: 'HOURLY', hourly_rate_paise: 60_000 } as Listing;
const pkg = {
  listing_type: 'PACKAGE',
  package_price_paise: 150_000,
  package_duration_minutes: 180,
} as Listing;

describe('previewTotalPaise (mirrors the backend quote)', () => {
  it('multiplies the hourly rate by the duration', () => {
    expect(previewTotalPaise(hourly, 120)).toBe(120_000);
    expect(previewTotalPaise(hourly, 90)).toBe(90_000);
  });

  it('rounds half up to the paisa like the server', () => {
    // 333 paise/h for 30 min = 166.5 -> 167
    expect(previewTotalPaise({ ...hourly, hourly_rate_paise: 333 }, 30)).toBe(167);
  });

  it('uses the package price as the total', () => {
    expect(previewTotalPaise(pkg, 180)).toBe(150_000);
  });

  it('returns null when there is nothing to price', () => {
    expect(previewTotalPaise({ ...hourly, hourly_rate_paise: null } as Listing, 60)).toBeNull();
    expect(previewTotalPaise(hourly, 0)).toBeNull();
  });
});
