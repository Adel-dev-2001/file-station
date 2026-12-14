import { describe, expect, it } from 'vitest';

import { formatJsonLossless } from '@/lib/jsonFormat';

describe('formatJsonLossless', () => {
  it('preserves big integers, trailing zeros, exponents, and -0 verbatim', () => {
    const raw =
      '{"big":12345678901234567890,"dec":1.10,"sci":1e3,"negZero":-0}';
    const formatted = formatJsonLossless(raw);
    expect(formatted).toBe(
      [
        '{',
        '  "big": 12345678901234567890,',
        '  "dec": 1.10,',
        '  "sci": 1e3,',
        '  "negZero": -0',
        '}',
      ].join('\n'),
    );
    expect(formatJsonLossless(formatted, { minify: true })).toBe(raw);
  });

  it('preserves duplicate keys in their original order', () => {
    const raw = '{"key": 1, "key": 2}';
    expect(formatJsonLossless(raw)).toBe(
      ['{', '  "key": 1,', '  "key": 2', '}'].join('\n'),
    );
    expect(formatJsonLossless(raw, { minify: true })).toBe('{"key":1,"key":2}');
  });

  it('preserves unicode escapes, escaped quotes, and slashes inside strings', () => {
    const raw = '{"u":"\\u0041\\u00e9","q":"a\\"b\\\\c\\/d","colon":"{a:1}"}';
    const formatted = formatJsonLossless(raw);
    expect(formatted).toContain('"\\u0041\\u00e9"');
    expect(formatted).toContain('"a\\"b\\\\c\\/d"');
    expect(formatted).toContain('"{a:1}"');
    expect(formatJsonLossless(formatted, { minify: true })).toBe(raw);
  });

  it('formats nested structures and keeps empty containers compact', () => {
    const raw =
      '{"emptyObj":{ \n },"emptyArr":[ \t ],"nested":[{"a":[true,null]}]}';
    expect(formatJsonLossless(raw)).toBe(
      [
        '{',
        '  "emptyObj": {},',
        '  "emptyArr": [],',
        '  "nested": [',
        '    {',
        '      "a": [',
        '        true,',
        '        null',
        '      ]',
        '    }',
        '  ]',
        '}',
      ].join('\n'),
    );
    expect(
      formatJsonLossless(
        '{ "msg" : "keep  spaces\\n\\t\\"here\\"" , "a" : [ ] }',
        {
          minify: true,
        },
      ),
    ).toBe('{"msg":"keep  spaces\\n\\t\\"here\\"","a":[]}');
  });

  it('handles root primitive values and throws SyntaxError on invalid JSON', () => {
    expect(formatJsonLossless('  12345678901234567890  ')).toBe(
      '12345678901234567890',
    );
    expect(formatJsonLossless('  -0  ', { minify: true })).toBe('-0');
    expect(() => formatJsonLossless('{"broken": }')).toThrow(SyntaxError);
    expect(() => formatJsonLossless('{unquoted: 1}')).toThrow(SyntaxError);
  });

  it('formats a large JSON payload quickly', () => {
    const items = Array.from(
      { length: 5000 },
      (_, i) => `{"id":${i},"big":1234567890123456789${i % 10},"val":1.10}`,
    );
    const large = `[${items.join(',')}]`;
    const start = performance.now();
    const formatted = formatJsonLossless(large);
    const elapsed = performance.now() - start;
    expect(formatted).toContain('12345678901234567890');
    expect(elapsed).toBeLessThan(1000);
  });
});
