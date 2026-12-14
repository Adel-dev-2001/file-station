import { describe, expect, it } from 'vitest';

import { offsetToLineColumn, validateJsonWithLocation } from '@/lib/jsonError';

import type { JsonErrorReason } from '@/lib/jsonError';

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateValidJson(rand: () => number, depth = 0): string {
  const kind = depth >= 3 ? Math.floor(rand() * 5) : Math.floor(rand() * 7);
  switch (kind) {
    case 0:
      return 'true';
    case 1:
      return 'false';
    case 2:
      return 'null';
    case 3: {
      const nums = [
        '0',
        '-0',
        '42',
        '-12345678901234567890',
        '3.14',
        '1.10',
        '1e3',
        '-0.005E+12',
        '9e-2',
      ];
      return nums[Math.floor(rand() * nums.length)];
    }
    case 4: {
      const strs = [
        '""',
        '"hello"',
        '"line\\nbreak\\t\\"quote\\"\\\\slash\\/"',
        '"\\u0041\\u0627\\uD83D\\uDE80"',
        '"مرحباً Привет"',
      ];
      return strs[Math.floor(rand() * strs.length)];
    }
    case 5: {
      const count = Math.floor(rand() * 4);
      const items: string[] = [];
      for (let i = 0; i < count; i += 1) {
        items.push(generateValidJson(rand, depth + 1));
      }
      return `[${items.join(rand() > 0.5 ? ', ' : ',\n')}]`;
    }
    default: {
      const count = Math.floor(rand() * 4);
      const keys = ['"a"', '"b"', '"id"', '"nested"', '"k\\u0031"'];
      const entries: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const key = keys[Math.floor(rand() * keys.length)];
        entries.push(`${key}: ${generateValidJson(rand, depth + 1)}`);
      }
      return `{${entries.join(rand() > 0.5 ? ', ' : ',\r\n')}}`;
    }
  }
}

const MUTATION_CHARS = [
  '{',
  '}',
  '[',
  ']',
  ':',
  ',',
  '"',
  '\\',
  '0',
  '1',
  '-',
  '+',
  '.',
  'e',
  'E',
  't',
  'f',
  'n',
  'u',
  'x',
  ' ',
  '\n',
  '\r',
  '\t',
  '\u0000',
  '\u0007',
  '\u00a0',
  '\ufeff',
];

function mutateJson(base: string, rand: () => number): string {
  const mode = Math.floor(rand() * 6);
  const pos = Math.floor(rand() * (base.length + 1));
  if (mode === 0 && base.length > 0) {
    // Delete a character
    const idx = Math.floor(rand() * base.length);
    return base.slice(0, idx) + base.slice(idx + 1);
  }
  if (mode === 1) {
    // Insert a character
    const ch = MUTATION_CHARS[Math.floor(rand() * MUTATION_CHARS.length)];
    return base.slice(0, pos) + ch + base.slice(pos);
  }
  if (mode === 2 && base.length > 1) {
    // Swap two adjacent characters
    const idx = Math.floor(rand() * (base.length - 1));
    return base.slice(0, idx) + base[idx + 1] + base[idx] + base.slice(idx + 2);
  }
  if (mode === 3 && base.length > 0) {
    // Truncate
    const cut = Math.floor(rand() * base.length);
    return base.slice(0, cut);
  }
  if (mode === 4) {
    // Duplicate a comma or inject trailing comma
    const commaIdx = base.indexOf(',');
    if (commaIdx !== -1) {
      return `${base.slice(0, commaIdx)},,${base.slice(commaIdx + 1)}`;
    }
    return `${base},`;
  }
  // Append trailing token
  return `${base} ${MUTATION_CHARS[Math.floor(rand() * MUTATION_CHARS.length)]}`;
}

function nativeJsonValid(input: string): boolean {
  try {
    JSON.parse(input);
    return true;
  } catch {
    return false;
  }
}

describe('jsonError', () => {
  it('accepts valid JSON documents including empty containers, escapes, and big numbers', () => {
    const validCases = [
      '{}',
      '[]',
      'null',
      'true',
      'false',
      '0',
      '-0',
      '12345678901234567890',
      '3.14e-2',
      '"hello\\n\\t\\"\\\\\\/\\b\\f\\r\\u0041"',
      '{"ok": true, "n": [1, 2, {"nested": []}]}',
    ];
    for (const sample of validCases) {
      expect(validateJsonWithLocation(sample), sample).toEqual({ valid: true });
    }
  });

  it('reports 1-based line, column, and reason for every invalid JSON category', () => {
    const cases: Array<[string, number, number, JsonErrorReason]> = [
      ['{"a":}', 1, 6, 'missingValue'],
      ['[1,,2]', 1, 4, 'missingValue'],
      ['[1,]', 1, 4, 'trailingComma'],
      ['{"a":1,}', 1, 8, 'trailingComma'],
      ['{a: 1}', 1, 2, 'unexpectedToken'],
      ['{"a": 1 2}', 1, 9, 'unexpectedToken'],
      ['undefined', 1, 1, 'unexpectedToken'],
      ['[1}', 1, 3, 'mismatchedBracket'],
      ['{"a": 1]', 1, 8, 'mismatchedBracket'],
      ['[}', 1, 2, 'mismatchedBracket'],
      ['{]', 1, 2, 'mismatchedBracket'],
      ['[1, 2', 1, 6, 'missingBracket'],
      ['{"a": 1', 1, 8, 'missingBracket'],
      ['"unterminated', 1, 14, 'unterminatedString'],
      ['"bad\\a"', 1, 5, 'invalidEscape'],
      ['"bad\\u123g"', 1, 5, 'invalidEscape'],
      ['"line\nbreak"', 1, 6, 'controlCharacter'],
      ['01', 1, 2, 'invalidNumber'],
      ['1.', 1, 3, 'invalidNumber'],
      ['1e+', 1, 4, 'invalidNumber'],
      ['{} []', 1, 4, 'trailingCharacters'],
      ['', 1, 1, 'unexpectedEnd'],
      ['   ', 1, 4, 'unexpectedEnd'],
      ['{"a": ', 1, 7, 'unexpectedEnd'],
    ];

    for (const [sample, line, column, reason] of cases) {
      const result = validateJsonWithLocation(sample);
      expect(result, sample).toEqual({
        valid: false,
        location: { line, column },
        reason,
      });
    }
  });

  it('computes accurate line and column for multiline LF and CRLF inputs', () => {
    const lf = '{\n  "a": 1,\n  b: 2\n}';
    expect(validateJsonWithLocation(lf)).toEqual({
      valid: false,
      location: { line: 3, column: 3 },
      reason: 'unexpectedToken',
    });

    const crlf = '{\r\n  "a": 1,\r\n  "b": }\r\n';
    expect(validateJsonWithLocation(crlf)).toEqual({
      valid: false,
      location: { line: 3, column: 8 },
      reason: 'missingValue',
    });
    expect(offsetToLineColumn(crlf, crlf.indexOf('}'))).toEqual({
      line: 3,
      column: 8,
    });
  });

  it('counts columns in Unicode code points across emoji, astral keys, CRLF, and tabs', () => {
    expect(validateJsonWithLocation('["😀",]')).toEqual({
      valid: false,
      location: { line: 1, column: 6 },
      reason: 'trailingComma',
    });

    expect(validateJsonWithLocation('["😀🚀",]')).toEqual({
      valid: false,
      location: { line: 1, column: 7 },
      reason: 'trailingComma',
    });

    expect(validateJsonWithLocation('{"🔑": }')).toEqual({
      valid: false,
      location: { line: 1, column: 7 },
      reason: 'missingValue',
    });

    expect(validateJsonWithLocation('{"𝐀": 1, }')).toEqual({
      valid: false,
      location: { line: 1, column: 10 },
      reason: 'trailingComma',
    });

    const multilineAstralTabs = '{\r\n\t"𝐀": "🚀",\r\n\t"😀": ]\r\n}';
    expect(validateJsonWithLocation(multilineAstralTabs)).toEqual({
      valid: false,
      location: { line: 3, column: 7 },
      reason: 'mismatchedBracket',
    });
    expect(
      offsetToLineColumn(multilineAstralTabs, multilineAstralTabs.indexOf(']')),
    ).toEqual({
      line: 3,
      column: 7,
    });

    // Unpaired high surrogate still counts as one unit rather than skipping the next ASCII char.
    expect(validateJsonWithLocation('"\uD83D" 1')).toEqual({
      valid: false,
      location: { line: 1, column: 5 },
      reason: 'trailingCharacters',
    });
  });

  it('matches JSON.parse accept/reject across 20,000 fuzzed inputs and locates 100% of errors', () => {
    const rand = createMulberry32(20261124);
    let rejectedCount = 0;

    for (let i = 0; i < 20_000; i += 1) {
      const base = generateValidJson(rand);
      const sample = i % 5 === 0 ? base : mutateJson(base, rand);
      const expectedValid = nativeJsonValid(sample);
      const actual = validateJsonWithLocation(sample);

      expect(actual.valid, `case #${i}: ${JSON.stringify(sample)}`).toBe(
        expectedValid,
      );
      if (!actual.valid) {
        rejectedCount += 1;
        expect(actual.location.line).toBeGreaterThanOrEqual(1);
        expect(actual.location.column).toBeGreaterThanOrEqual(1);
        expect(actual.reason).toBeTruthy();
      }
    }

    expect(rejectedCount).toBeGreaterThan(10_000);
  });
});
