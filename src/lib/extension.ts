import { FILE_LIMITS } from '@/lib/fileLimits';

const EXTENSION_PATTERN = new RegExp(
  `^[a-z0-9]{${FILE_LIMITS.extension.minLength},${FILE_LIMITS.extension.maxLength}}$`,
  'i',
);

export function normalizeExtension(raw: string): string {
  return raw.trim().replace(/^\.+/, '').toLowerCase();
}

export function isValidExtension(raw: string): boolean {
  const normalized = normalizeExtension(raw);
  return EXTENSION_PATTERN.test(normalized);
}

export function extractFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  // A leading dot alone (for example, .bashrc) is part of the filename, not an extension.
  if (lastDot > 0 && lastDot < filename.length - 1) {
    return filename.slice(lastDot + 1);
  }
  return '';
}

export function getFileBaseName(filename: string): string {
  const withoutTrailingDots = filename.replace(/\.+$/, '');
  if (!withoutTrailingDots) {
    return '';
  }
  if (withoutTrailingDots !== filename) {
    return withoutTrailingDots;
  }

  const lastDot = filename.lastIndexOf('.');
  if (lastDot > 0) {
    return filename.slice(0, lastDot);
  }
  return filename;
}

export function getConvertedBaseName(
  filename: string,
  fallback = 'image',
): string {
  // Dotfiles such as ".png" have no stem before the leading dot; use a safe fallback name.
  if (filename.startsWith('.')) {
    return fallback;
  }
  const base = getFileBaseName(filename).trim();
  return base || fallback;
}

export function replaceFileExtension(
  filename: string,
  rawExtension: string,
): string {
  const normalized = normalizeExtension(rawExtension);
  if (!isValidExtension(normalized)) {
    throw new Error('Invalid file extension');
  }
  const base = getFileBaseName(filename) || 'file';
  return `${base}.${normalized}`;
}
