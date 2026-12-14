import { describe, expect, it, vi } from 'vitest';

import {
  CHARACTER_SETS,
  generatePassword,
  PASSWORD_LENGTH_MAX,
  PASSWORD_LENGTH_MIN,
  randomInt,
} from '@/services/passwordService';

describe('passwordService', () => {
  it('enforces length bounds and rejects invalid options', () => {
    const allEnabled = {
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    };
    const noneEnabled = {
      uppercase: false,
      lowercase: false,
      numbers: false,
      symbols: false,
    };

    expect(generatePassword(PASSWORD_LENGTH_MIN - 1, allEnabled)).toBe('');
    expect(generatePassword(PASSWORD_LENGTH_MAX + 1, allEnabled)).toBe('');
    expect(generatePassword(12.5, allEnabled)).toBe('');
    expect(generatePassword(12, noneEnabled)).toBe('');
  });

  it('includes at least one character from every enabled group and only allowed characters', () => {
    const options = {
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    };
    const allowed = new Set(
      (
        CHARACTER_SETS.uppercase +
        CHARACTER_SETS.lowercase +
        CHARACTER_SETS.numbers +
        CHARACTER_SETS.symbols
      ).split(''),
    );

    const password = generatePassword(PASSWORD_LENGTH_MIN, options);
    expect(password).toHaveLength(PASSWORD_LENGTH_MIN);
    expect(password).toMatch(/[A-Z]/);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[0-9]/);
    expect(
      [...password].some((char) => CHARACTER_SETS.symbols.includes(char)),
    ).toBe(true);
    expect([...password].every((char) => allowed.has(char))).toBe(true);
  });

  it('respects disabled character groups', () => {
    const password = generatePassword(32, {
      uppercase: false,
      lowercase: true,
      numbers: true,
      symbols: false,
    });
    expect(password).toHaveLength(32);
    expect(password).toMatch(/^[a-z0-9]+$/);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[0-9]/);
  });

  it('retries via rejection sampling when random values fall in the biased tail', () => {
    const maxExclusive = 3;
    const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive; // 4294967295
    // First sample equals limit (must be rejected), second sample is valid (5 -> 5 % 3 === 2).
    const sequence = [limit, 5];
    let index = 0;

    const onCall = vi.fn();
    const getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
      onCall();
      if (array instanceof Uint32Array) {
        array[0] = sequence[index++];
      }
      return array;
    };

    const result = randomInt(maxExclusive, { getRandomValues });
    expect(result).toBe(2);
    expect(onCall).toHaveBeenCalledTimes(2);
  });

  it('throws RangeError for invalid randomInt bounds', () => {
    expect(() => randomInt(0)).toThrow(RangeError);
    expect(() => randomInt(-1)).toThrow(RangeError);
    expect(() => randomInt(1.5)).toThrow(RangeError);
  });
});
