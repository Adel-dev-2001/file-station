import { describe, expect, it } from 'vitest';

import {
  FILE_LIMITS,
  isValidFileSize,
  isWithinPixelLimit,
} from '@/lib/fileLimits';

describe('fileLimits', () => {
  it('validates file byte sizes against upper bounds', () => {
    expect(isValidFileSize(1, FILE_LIMITS.pdf.maxFileBytes)).toBe(true);
    expect(
      isValidFileSize(
        FILE_LIMITS.pdf.maxFileBytes,
        FILE_LIMITS.pdf.maxFileBytes,
      ),
    ).toBe(true);
    expect(isValidFileSize(0, FILE_LIMITS.pdf.maxFileBytes)).toBe(false);
    expect(isValidFileSize(-10, FILE_LIMITS.pdf.maxFileBytes)).toBe(false);
    expect(
      isValidFileSize(
        FILE_LIMITS.pdf.maxFileBytes + 1,
        FILE_LIMITS.pdf.maxFileBytes,
      ),
    ).toBe(false);
    expect(isValidFileSize(Number.NaN, FILE_LIMITS.image.maxFileBytes)).toBe(
      false,
    );
  });

  it('validates image dimensions against the 20 MP pixel limit', () => {
    expect(isWithinPixelLimit(4000, 5000)).toBe(true);
    expect(isWithinPixelLimit(4001, 5000)).toBe(false);
    expect(isWithinPixelLimit(0, 1000)).toBe(false);
    expect(isWithinPixelLimit(1000, -5)).toBe(false);
  });
});
