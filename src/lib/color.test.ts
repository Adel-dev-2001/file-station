import { describe, expect, it } from 'vitest';

import {
  contrastRatio,
  hasQrContrastIssue,
  relativeLuminance,
} from '@/lib/color';

describe('color contrast utilities', () => {
  it('computes relative luminance and contrast ratio for black and white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBe(1);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('detects inverted or low-contrast QR palettes', () => {
    expect(hasQrContrastIssue('#000000', '#ffffff')).toBe(false);
    expect(hasQrContrastIssue('#1e293b', '#f8fafc')).toBe(false);
    // Inverted: light foreground on dark background
    expect(hasQrContrastIssue('#ffffff', '#16181d')).toBe(true);
    // Low contrast: medium gray on light gray
    expect(hasQrContrastIssue('#9ca3af', '#e5e7eb')).toBe(true);
  });

  it('handles invalid hex gracefully', () => {
    expect(relativeLuminance('not-a-color')).toBeNull();
    expect(contrastRatio('bad', '#ffffff')).toBeNull();
    expect(hasQrContrastIssue('bad', '#ffffff')).toBe(false);
  });
});
