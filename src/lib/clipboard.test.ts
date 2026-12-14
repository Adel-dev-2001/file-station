import { describe, expect, it, vi } from 'vitest';

import { copyTextToClipboard } from '@/lib/clipboard';

import type { ClipboardEnv } from '@/lib/clipboard';

function createMockDocument(execImpl: () => boolean) {
  const appended: unknown[] = [];
  const removed: unknown[] = [];
  const select = vi.fn();
  const setAttribute = vi.fn();

  const mockDoc = {
    createElement: vi.fn(() => ({
      value: '',
      style: { position: '', opacity: '' },
      setAttribute,
      select,
    })),
    body: {
      appendChild: vi.fn((node: unknown) => {
        appended.push(node);
        return node;
      }),
      removeChild: vi.fn((node: unknown) => {
        removed.push(node);
        return node;
      }),
    },
    execCommand: vi.fn(execImpl),
  };

  return {
    doc: mockDoc as unknown as NonNullable<ClipboardEnv['document']>,
    appended,
    removed,
    select,
    execCommand: mockDoc.execCommand,
  };
}

describe('copyTextToClipboard', () => {
  it('returns false immediately for empty strings', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await copyTextToClipboard('', { clipboard: { writeText } })).toBe(
      false,
    );
    expect(writeText).not.toHaveBeenCalled();
  });

  it('returns true when navigator.clipboard.writeText resolves', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(
      await copyTextToClipboard('secret', { clipboard: { writeText } }),
    ).toBe(true);
    expect(writeText).toHaveBeenCalledWith('secret');
  });

  it('returns false when navigator.clipboard.writeText rejects (permission denied)', async () => {
    const writeText = vi
      .fn()
      .mockRejectedValue(new Error('NotAllowedError: Permission denied'));
    expect(
      await copyTextToClipboard('secret', { clipboard: { writeText } }),
    ).toBe(false);
  });

  it('uses execCommand fallback and returns true only when execCommand returns true', async () => {
    const { doc, appended, removed, select, execCommand } = createMockDocument(
      () => true,
    );
    expect(
      await copyTextToClipboard('fallback text', {
        clipboard: null,
        document: doc,
      }),
    ).toBe(true);
    expect(select).toHaveBeenCalledTimes(1);
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(appended).toHaveLength(1);
    expect(removed).toHaveLength(1);
  });

  it('returns false when navigator.clipboard is missing and execCommand returns false', async () => {
    const { doc, appended, removed } = createMockDocument(() => false);
    expect(
      await copyTextToClipboard('denied fallback', {
        clipboard: null,
        document: doc,
      }),
    ).toBe(false);
    expect(appended).toHaveLength(1);
    expect(removed).toHaveLength(1);
  });

  it('returns false and still cleans up the textarea when execCommand throws', async () => {
    const { doc, appended, removed } = createMockDocument(() => {
      throw new Error('execCommand blocked');
    });
    expect(
      await copyTextToClipboard('blocked', {
        clipboard: null,
        document: doc,
      }),
    ).toBe(false);
    expect(appended).toHaveLength(1);
    expect(removed).toHaveLength(1);
  });
});
