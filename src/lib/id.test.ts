import { describe, expect, it, vi } from 'vitest';

import { createUniqueId } from '@/lib/id';

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('createUniqueId', () => {
  it('uses crypto.randomUUID when available', () => {
    const randomUUID = vi
      .fn<() => `${string}-${string}-${string}-${string}-${string}`>()
      .mockReturnValue('11111111-2222-4333-8444-555555555555');
    const mockCrypto = { randomUUID } as unknown as Crypto;

    expect(createUniqueId(mockCrypto)).toBe(
      '11111111-2222-4333-8444-555555555555',
    );
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it('falls back to a valid v4 UUID via getRandomValues in non-secure contexts', () => {
    const mockCrypto = {
      getRandomValues: <T extends ArrayBufferView | null>(arr: T): T => {
        if (arr instanceof Uint8Array) {
          for (let i = 0; i < arr.length; i += 1) {
            arr[i] = (i * 17 + 5) & 0xff;
          }
        }
        return arr;
      },
    } as unknown as Crypto;

    const id = createUniqueId(mockCrypto);
    expect(id).toMatch(UUID_V4_RE);
  });

  it('generates distinct fallback IDs when Web Crypto is unavailable', () => {
    const first = createUniqueId(undefined);
    const second = createUniqueId(undefined);

    expect(first).not.toBe('');
    expect(second).not.toBe('');
    expect(first).not.toBe(second);
  });
});
