import { describe, expect, it } from 'vitest';
import css from '../index.css?raw';
import { contrastRatio } from './contrast';

// Read the real tokens, so changing a colour in index.css re-runs this check.
const token = (name: string) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`token --color-${name} not found`);
  return m[1];
};
const WHITE = '#ffffff';

describe('colour contrast (WCAG AA)', () => {
  it('computes known ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  // [foreground, background] pairs used for body text: need 4.5:1
  const text: [string, string][] = [
    ['ink', 'bg'], ['ink', 'surface'], ['ink-2', 'bg'], ['ink-2', 'surface'], ['ink-2', 'primary-light'],
    ['primary', 'surface'], ['primary', 'bg'], ['primary', 'primary-light'], ['primary-dark', 'primary-light'],
    ['success', 'success-light'], ['success', 'surface'], ['warning', 'warning-light'], ['warning', 'surface'],
    ['error', 'error-light'], ['error', 'surface'], ['info', 'info-light'], ['info', 'surface'],
  ];
  it.each(text)('%s on %s ≥ 4.5', (fg, bg) => {
    expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['primary', 'primary-dark', 'error', 'error-dark', 'success', 'info'])('white text on %s ≥ 4.5', (bg) => {
    expect(contrastRatio(WHITE, token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it('input borders and focus ring are visible (≥ 3:1 for UI parts)', () => {
    expect(contrastRatio(token('line-strong'), token('surface'))).toBeGreaterThanOrEqual(3);
    // The yellow focus ring is always drawn next to a dark ink ring.
    expect(contrastRatio(token('focus'), token('ink'))).toBeGreaterThanOrEqual(3);
  });
});
