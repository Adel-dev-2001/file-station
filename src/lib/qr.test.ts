import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { QRCodeSVG } from 'qrcode.react';
import { describe, expect, it } from 'vitest';

import {
  detectQrEncodingMode,
  getQrCapacityStatus,
  getUtf8ByteLength,
  QR_CAPACITY_BY_MODE,
} from '@/lib/qr';

function renderQrAtLevelH(value: string): string {
  return renderToString(createElement(QRCodeSVG, { value, level: 'H' }));
}

describe('qr capacity helpers', () => {
  it('measures UTF-8 byte length accurately for ASCII, Arabic, Russian, and emoji', () => {
    expect(getUtf8ByteLength('')).toBe(0);
    expect(getUtf8ByteLength('hello')).toBe(5);
    // Arabic and Cyrillic characters take 2 bytes each in UTF-8; 4-byte emoji take 4 bytes.
    expect(getUtf8ByteLength('مرحبا')).toBe(10);
    expect(getUtf8ByteLength('Привет')).toBe(12);
    expect(getUtf8ByteLength('🚀')).toBe(4);
  });

  it('detects numeric, alphanumeric, and byte modes matching qrcode.react', () => {
    expect(detectQrEncodingMode('')).toBe('byte');
    expect(detectQrEncodingMode('0123456789')).toBe('numeric');
    expect(detectQrEncodingMode('HELLO WORLD 09 $%*+-./:')).toBe(
      'alphanumeric',
    );
    expect(detectQrEncodingMode('hello')).toBe('byte');
    expect(detectQrEncodingMode('مرحبا')).toBe('byte');
    expect(detectQrEncodingMode('🚀')).toBe('byte');
  });

  it('matches qrcode.react empirically at exact level H capacity and capacity+1 for every mode', () => {
    const modeSamples: Array<{
      mode: 'numeric' | 'alphanumeric' | 'byte';
      char: string;
      expectedCap: number;
    }> = [
      {
        mode: 'numeric',
        char: '9',
        expectedCap: QR_CAPACITY_BY_MODE.numeric.H,
      },
      {
        mode: 'alphanumeric',
        char: 'A',
        expectedCap: QR_CAPACITY_BY_MODE.alphanumeric.H,
      },
      { mode: 'byte', char: 'a', expectedCap: QR_CAPACITY_BY_MODE.byte.H },
    ];

    for (const { mode, char, expectedCap } of modeSamples) {
      const exact = char.repeat(expectedCap);
      const exactStatus = getQrCapacityStatus(exact, 'H');
      expect(exactStatus.mode).toBe(mode);
      expect(exactStatus.used).toBe(expectedCap);
      expect(exactStatus.max).toBe(expectedCap);
      expect(exactStatus.remaining).toBe(0);
      expect(exactStatus.isWithinCapacity).toBe(true);
      expect(renderQrAtLevelH(exact)).toContain('<svg');

      const over = char.repeat(expectedCap + 1);
      const overStatus = getQrCapacityStatus(over, 'H');
      expect(overStatus.mode).toBe(mode);
      expect(overStatus.used).toBe(expectedCap + 1);
      expect(overStatus.remaining).toBe(-1);
      expect(overStatus.isWithinCapacity).toBe(false);
      expect(() => renderQrAtLevelH(over)).toThrow();
    }
  });

  it('handles 1300 uppercase A, 1300 lowercase a, 3000 digits, emoji, and Arabic at level H', () => {
    const upper1300 = 'A'.repeat(1300);
    const upperStatus = getQrCapacityStatus(upper1300, 'H');
    expect(upperStatus.mode).toBe('alphanumeric');
    expect(upperStatus.unit).toBe('chars');
    expect(upperStatus.isWithinCapacity).toBe(true);
    expect(renderQrAtLevelH(upper1300)).toContain('<svg');

    const lower1300 = 'a'.repeat(1300);
    const lowerStatus = getQrCapacityStatus(lower1300, 'H');
    expect(lowerStatus.mode).toBe('byte');
    expect(lowerStatus.unit).toBe('bytes');
    expect(lowerStatus.isWithinCapacity).toBe(false);
    expect(() => renderQrAtLevelH(lower1300)).toThrow();

    const digits3000 = '7'.repeat(3000);
    const digitsStatus = getQrCapacityStatus(digits3000, 'H');
    expect(digitsStatus.mode).toBe('numeric');
    expect(digitsStatus.unit).toBe('chars');
    expect(digitsStatus.isWithinCapacity).toBe(true);
    expect(renderQrAtLevelH(digits3000)).toContain('<svg');

    // 318 * 4 = 1272 bytes fits; 319 * 4 = 1276 bytes exceeds 1273.
    const emojiFits = '🚀'.repeat(318);
    expect(getQrCapacityStatus(emojiFits, 'H').isWithinCapacity).toBe(true);
    expect(renderQrAtLevelH(emojiFits)).toContain('<svg');
    const emojiOver = '🚀'.repeat(319);
    expect(getQrCapacityStatus(emojiOver, 'H').isWithinCapacity).toBe(false);
    expect(() => renderQrAtLevelH(emojiOver)).toThrow();

    // 636 * 2 = 1272 bytes fits; 637 * 2 = 1274 bytes exceeds 1273.
    const arabicFits = 'م'.repeat(636);
    expect(getQrCapacityStatus(arabicFits, 'H').isWithinCapacity).toBe(true);
    expect(renderQrAtLevelH(arabicFits)).toContain('<svg');
    const arabicOver = 'م'.repeat(637);
    expect(getQrCapacityStatus(arabicOver, 'H').isWithinCapacity).toBe(false);
    expect(() => renderQrAtLevelH(arabicOver)).toThrow();
  });

  it('supports capacity lookups across all modes and error correction levels', () => {
    expect(getQrCapacityStatus('9'.repeat(7089), 'L').isWithinCapacity).toBe(
      true,
    );
    expect(getQrCapacityStatus('9'.repeat(7090), 'L').isWithinCapacity).toBe(
      false,
    );
    expect(getQrCapacityStatus('A'.repeat(4296), 'L').isWithinCapacity).toBe(
      true,
    );
    expect(getQrCapacityStatus('A'.repeat(4297), 'L').isWithinCapacity).toBe(
      false,
    );
    expect(getQrCapacityStatus('a'.repeat(2953), 'L').isWithinCapacity).toBe(
      true,
    );
    expect(getQrCapacityStatus('a'.repeat(2954), 'L').isWithinCapacity).toBe(
      false,
    );
    expect(getQrCapacityStatus('a'.repeat(2331), 'M').isWithinCapacity).toBe(
      true,
    );
    expect(getQrCapacityStatus('a'.repeat(1663), 'Q').isWithinCapacity).toBe(
      true,
    );
  });
});
