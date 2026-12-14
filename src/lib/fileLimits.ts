export const FILE_LIMITS = {
  pdf: {
    minFiles: 2,
    maxFiles: 20,
    maxFileBytes: 50 * 1024 * 1024,
    maxTotalBytes: 100 * 1024 * 1024,
  },
  image: {
    maxFileBytes: 20 * 1024 * 1024,
    maxPixels: 20_000_000,
  },
  extension: {
    maxFileBytes: 100 * 1024 * 1024,
    minLength: 1,
    maxLength: 12,
  },
} as const;

export function isValidFileSize(bytes: number, maxBytes: number): boolean {
  return Number.isFinite(bytes) && bytes > 0 && bytes <= maxBytes;
}

export function isWithinPixelLimit(width: number, height: number): boolean {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0 &&
    width * height <= FILE_LIMITS.image.maxPixels
  );
}
