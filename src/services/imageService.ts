import { isWithinPixelLimit } from '@/lib/fileLimits';

import type { OutputFormat } from '@/types/image';

export class UnsupportedOutputFormatError extends Error {
  readonly requestedFormat: OutputFormat;
  readonly actualFormat: string;

  constructor(requestedFormat: OutputFormat, actualFormat: string) {
    super(
      `Browser returned "${actualFormat}" instead of requested "${requestedFormat}".`,
    );
    this.name = 'UnsupportedOutputFormatError';
    this.requestedFormat = requestedFormat;
    this.actualFormat = actualFormat;
  }
}

export function validateConvertedBlob(
  blob: Blob | null,
  requestedFormat: OutputFormat,
): Blob {
  if (!blob) {
    throw new Error('Image conversion to blob failed');
  }
  // Some browsers silently fall back to PNG when canvas WebP encoding is unsupported.
  if (blob.type && blob.type !== requestedFormat) {
    throw new UnsupportedOutputFormatError(requestedFormat, blob.type);
  }
  return blob;
}

export function supportsCanvasFormat(format: OutputFormat): boolean {
  if (format !== 'image/webp') {
    return true;
  }
  if (typeof document === 'undefined') {
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export function convertImage(
  imgUrl: string,
  outputFormat: OutputFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!isWithinPixelLimit(width, height)) {
        reject(
          new Error(
            'Image dimensions are empty or exceed the 20-megapixel limit.',
          ),
        );
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Canvas 2D context is not available'));
        return;
      }

      // JPEG has no alpha channel; fill white so transparent pixels do not turn black.
      if (outputFormat === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.drawImage(img, 0, 0);

      const safeQuality = Math.max(
        10,
        Math.min(100, Number.isFinite(quality) ? quality : 90),
      );
      const q = safeQuality / 100;

      canvas.toBlob(
        (blob) => {
          try {
            resolve(validateConvertedBlob(blob, outputFormat));
          } catch (error) {
            reject(error);
          }
        },
        outputFormat,
        outputFormat === 'image/png' ? undefined : q,
      );
    };

    img.onerror = () => {
      reject(new Error('Failed to load original image file for conversion'));
    };

    img.src = imgUrl;
  });
}
