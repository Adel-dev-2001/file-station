import { describe, expect, it } from 'vitest';

import {
  extractFileExtension,
  getConvertedBaseName,
  getFileBaseName,
  isValidExtension,
  normalizeExtension,
  replaceFileExtension,
} from '@/lib/extension';

describe('extension helpers', () => {
  it('normalizes and validates alphanumeric extensions of length 1..12', () => {
    expect(normalizeExtension(' .PDF ')).toBe('pdf');
    expect(isValidExtension('pdf')).toBe(true);
    expect(isValidExtension('.tar123456789')).toBe(true);
    expect(isValidExtension('')).toBe(false);
    expect(isValidExtension('toolongext123')).toBe(false);
    expect(isValidExtension('txt;rm')).toBe(false);
    expect(isValidExtension('a b')).toBe(false);
  });

  it('extracts extension and base name while preserving dotfiles and multi-dot names', () => {
    expect(extractFileExtension('report.pdf')).toBe('pdf');
    expect(getFileBaseName('report.pdf')).toBe('report');

    expect(extractFileExtension('archive.tar.gz')).toBe('gz');
    expect(getFileBaseName('archive.tar.gz')).toBe('archive.tar');

    expect(extractFileExtension('.bashrc')).toBe('');
    expect(getFileBaseName('.bashrc')).toBe('.bashrc');

    expect(extractFileExtension('README')).toBe('');
    expect(getFileBaseName('README')).toBe('README');
  });

  it('strips trailing dots so "file." and "a.b." do not produce double dots', () => {
    expect(getFileBaseName('file.')).toBe('file');
    expect(getFileBaseName('a.b.')).toBe('a.b');
    expect(getFileBaseName('file...')).toBe('file');
    expect(replaceFileExtension('file.', 'txt')).toBe('file.txt');
    expect(replaceFileExtension('a.b.', 'txt')).toBe('a.b.txt');
    expect(replaceFileExtension('.', 'txt')).toBe('file.txt');
  });

  it('returns safe output base names for converted files including dotfiles', () => {
    expect(getConvertedBaseName('photo.png')).toBe('photo');
    expect(getConvertedBaseName('my.photo.webp')).toBe('my.photo');
    expect(getConvertedBaseName('file.')).toBe('file');
    expect(getConvertedBaseName('.png')).toBe('image');
    expect(getConvertedBaseName('.hidden', 'file')).toBe('file');
  });

  it('replaces extension and throws on invalid target extension', () => {
    expect(replaceFileExtension('notes.txt', '.CSV')).toBe('notes.csv');
    expect(replaceFileExtension('.env', 'bak')).toBe('.env.bak');
    expect(() => replaceFileExtension('notes.txt', '../evil')).toThrow();
  });
});
