import { describe, expect, it } from 'vitest';

import { decodeBase64Utf8, encodeBase64Utf8 } from '@/lib/base64';

describe('base64', () => {
  it('round-trips English, Arabic, Russian, and emoji text', () => {
    const samples = [
      'Hello, File Station!',
      'مرحباً بك في محطة الملفات',
      'Привет, Файловая Станция!',
      'Rocket 🚀 and family 👨‍👩‍👧‍👦',
      'Mixed: Hello مرحباً Привет 🔐',
    ];

    for (const sample of samples) {
      const encoded = encodeBase64Utf8(sample);
      expect(decodeBase64Utf8(encoded)).toBe(sample);
    }
  });

  it('supports base64url alphabet, unpadded strings, and embedded whitespace', () => {
    const sample = 'subjects?_d=1&v=مرحبا>??';
    const standard = encodeBase64Utf8(sample);
    const base64url = standard
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const withWhitespace = `  ${base64url.slice(0, 8)}\n  ${base64url.slice(8)}  `;

    expect(decodeBase64Utf8(base64url)).toBe(sample);
    expect(decodeBase64Utf8(withWhitespace)).toBe(sample);
  });

  it('returns empty string for empty or whitespace-only decode input', () => {
    expect(decodeBase64Utf8('')).toBe('');
    expect(decodeBase64Utf8('   \n\t  ')).toBe('');
  });

  it('rejects malformed Base64 input', () => {
    expect(() => decodeBase64Utf8('!!!not-base64!!!')).toThrow();
    expect(() => decodeBase64Utf8('abcde')).toThrow();
  });

  it('rejects valid Base64 whose bytes are invalid UTF-8', () => {
    // 0xFF 0xFE is never valid UTF-8; base64 is "//4=".
    expect(() => decodeBase64Utf8('//4=')).toThrow();
  });
});
