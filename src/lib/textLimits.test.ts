import { describe, expect, it } from 'vitest';

import {
  getDisplayPreview,
  isLargeTextInput,
  isWithinTextInputLimit,
  TEXT_TOOL_LIMITS,
} from '@/lib/textLimits';

describe('textLimits helpers', () => {
  it('enforces the documented maximum input length', () => {
    expect(isWithinTextInputLimit('hello')).toBe(true);
    expect(isWithinTextInputLimit('a'.repeat(10), 10)).toBe(true);
    expect(isWithinTextInputLimit('a'.repeat(11), 10)).toBe(false);
    expect(TEXT_TOOL_LIMITS.maxInputChars).toBe(5 * 1024 * 1024);
  });

  it('flags large inputs above the non-blocking warning threshold within the max limit', () => {
    expect(TEXT_TOOL_LIMITS.largeInputWarningChars).toBe(1_000_000);
    expect(isLargeTextInput('a'.repeat(10), 10, 20)).toBe(false);
    expect(isLargeTextInput('a'.repeat(11), 10, 20)).toBe(true);
    expect(isLargeTextInput('a'.repeat(20), 10, 20)).toBe(true);
    expect(isLargeTextInput('a'.repeat(21), 10, 20)).toBe(false);
  });

  it('returns untruncated preview when output fits within display limit', () => {
    const preview = getDisplayPreview('short output', 100);
    expect(preview).toEqual({
      displayText: 'short output',
      isTruncated: false,
      totalChars: 12,
      displayedChars: 12,
    });
  });

  it('truncates multi-megabyte outputs to maxDisplayChars while reporting total length', () => {
    const large = 'A'.repeat(TEXT_TOOL_LIMITS.maxDisplayChars + 5000);
    const preview = getDisplayPreview(large);
    expect(preview.isTruncated).toBe(true);
    expect(preview.displayedChars).toBe(TEXT_TOOL_LIMITS.maxDisplayChars);
    expect(preview.displayText).toHaveLength(TEXT_TOOL_LIMITS.maxDisplayChars);
    expect(preview.totalChars).toBe(large.length);
  });
});
