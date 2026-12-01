import { formatPaise, rupeesToPaise } from '../money';

describe('formatPaise', () => {
  it.each([
    [0, '₹0'],
    [100, '₹1'],
    [50_000, '₹500'],
    [100_000, '₹1,000'],
    [1_234_567_800, '₹1,23,45,678'],
    [12_345_678, '₹1,23,456.78'],
    [99_999_999_900, '₹99,99,99,999'],
    [150_050, '₹1,500.50'],
    [5, '₹0.05'],
    [-250_000, '-₹2,500'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected);
  });

  it('uses Indian lakh/crore grouping, not thousands grouping', () => {
    expect(formatPaise(10_000_000)).toBe('₹1,00,000');
    expect(formatPaise(1_000_000_000)).toBe('₹1,00,00,000');
  });

  it('rejects non-integer paise (money must never be a float)', () => {
    expect(() => formatPaise(10.5)).toThrow();
    expect(() => formatPaise(Number.NaN)).toThrow();
  });
});

describe('rupeesToPaise', () => {
  it('converts whole rupees typed in a filter', () => {
    expect(rupeesToPaise(500)).toBe(50_000);
    expect(rupeesToPaise(0)).toBe(0);
  });
});
