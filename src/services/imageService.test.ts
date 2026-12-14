import { describe, expect, it } from 'vitest';

import {
  UnsupportedOutputFormatError,
  validateConvertedBlob,
} from '@/services/imageService';

describe('imageService output validation', () => {
  it('accepts blobs whose MIME type matches the requested output format', () => {
    const webpBlob = new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], {
      type: 'image/webp',
    });
    expect(validateConvertedBlob(webpBlob, 'image/webp')).toBe(webpBlob);
  });

  it('rejects silent PNG fallback when WebP was requested', () => {
    const pngFallback = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], {
      type: 'image/png',
    });
    expect(() => validateConvertedBlob(pngFallback, 'image/webp')).toThrowError(
      UnsupportedOutputFormatError,
    );
  });

  it('rejects null blobs from failed canvas encoding', () => {
    expect(() => validateConvertedBlob(null, 'image/jpeg')).toThrow(
      'Image conversion to blob failed',
    );
  });
});
