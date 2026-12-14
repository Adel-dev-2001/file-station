import { isJsonWhitespace } from './jsonFormat';

export interface JsonErrorLocation {
  line: number;
  column: number;
}

export type JsonErrorReason =
  | 'missingValue'
  | 'trailingComma'
  | 'unexpectedToken'
  | 'mismatchedBracket'
  | 'missingBracket'
  | 'unterminatedString'
  | 'invalidEscape'
  | 'controlCharacter'
  | 'invalidNumber'
  | 'trailingCharacters'
  | 'unexpectedEnd';

export type JsonValidationResult =
  | { valid: true }
  | { valid: false; location: JsonErrorLocation; reason: JsonErrorReason };

const OPEN_BRACE = 0x7b;
const CLOSE_BRACE = 0x7d;
const OPEN_BRACKET = 0x5b;
const CLOSE_BRACKET = 0x5d;

function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39;
}

function isHexDigit(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x46) ||
    (code >= 0x61 && code <= 0x66)
  );
}

export function offsetToLineColumn(
  input: string,
  offset: number,
): JsonErrorLocation {
  const clamped = Math.max(0, Math.min(offset, input.length));
  let line = 1;
  let column = 1;

  for (let i = 0; i < clamped; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 0x0a) {
      line += 1;
      column = 1;
    } else if (code === 0x0d) {
      // Treat CRLF as a single line break so reported lines match text editors.
      if (i + 1 < clamped && input.charCodeAt(i + 1) === 0x0a) {
        i += 1;
      }
      line += 1;
      column = 1;
    } else {
      // Count surrogate pairs as one Unicode code point so astral characters
      // (such as emoji) do not shift columns by an extra UTF-16 code unit.
      if (
        code >= 0xd800 &&
        code <= 0xdbff &&
        i + 1 < clamped &&
        input.charCodeAt(i + 1) >= 0xdc00 &&
        input.charCodeAt(i + 1) <= 0xdfff
      ) {
        i += 1;
      }
      column += 1;
    }
  }

  return { line, column };
}

type ScanOutcome =
  | { ok: true; next: number }
  | { ok: false; offset: number; reason: JsonErrorReason };

function scanString(input: string, start: number): ScanOutcome {
  const len = input.length;
  let i = start + 1;

  while (i < len) {
    const code = input.charCodeAt(i);
    if (code === 0x22) {
      return { ok: true, next: i + 1 };
    }
    if (code < 0x20) {
      return { ok: false, offset: i, reason: 'controlCharacter' };
    }
    if (code === 0x5c) {
      i += 1;
      if (i >= len) {
        return { ok: false, offset: i, reason: 'unterminatedString' };
      }
      const esc = input.charCodeAt(i);
      if (
        esc === 0x22 ||
        esc === 0x5c ||
        esc === 0x2f ||
        esc === 0x62 ||
        esc === 0x66 ||
        esc === 0x6e ||
        esc === 0x72 ||
        esc === 0x74
      ) {
        i += 1;
      } else if (esc === 0x75) {
        if (i + 4 >= len) {
          return { ok: false, offset: i - 1, reason: 'invalidEscape' };
        }
        if (
          !isHexDigit(input.charCodeAt(i + 1)) ||
          !isHexDigit(input.charCodeAt(i + 2)) ||
          !isHexDigit(input.charCodeAt(i + 3)) ||
          !isHexDigit(input.charCodeAt(i + 4))
        ) {
          return { ok: false, offset: i - 1, reason: 'invalidEscape' };
        }
        i += 5;
      } else {
        return { ok: false, offset: i - 1, reason: 'invalidEscape' };
      }
    } else {
      i += 1;
    }
  }

  return { ok: false, offset: len, reason: 'unterminatedString' };
}

function scanNumber(input: string, start: number): ScanOutcome {
  const len = input.length;
  let i = start;

  if (input.charCodeAt(i) === 0x2d) {
    i += 1;
    if (i >= len) {
      return { ok: false, offset: i, reason: 'invalidNumber' };
    }
  }

  const first = input.charCodeAt(i);
  if (first === 0x30) {
    i += 1;
    if (i < len && isDigit(input.charCodeAt(i))) {
      return { ok: false, offset: i, reason: 'invalidNumber' };
    }
  } else if (first >= 0x31 && first <= 0x39) {
    i += 1;
    while (i < len && isDigit(input.charCodeAt(i))) {
      i += 1;
    }
  } else {
    return { ok: false, offset: i, reason: 'invalidNumber' };
  }

  if (i < len && input.charCodeAt(i) === 0x2e) {
    i += 1;
    if (i >= len || !isDigit(input.charCodeAt(i))) {
      return { ok: false, offset: i, reason: 'invalidNumber' };
    }
    while (i < len && isDigit(input.charCodeAt(i))) {
      i += 1;
    }
  }

  if (i < len) {
    const exp = input.charCodeAt(i);
    if (exp === 0x65 || exp === 0x45) {
      i += 1;
      if (
        i < len &&
        (input.charCodeAt(i) === 0x2b || input.charCodeAt(i) === 0x2d)
      ) {
        i += 1;
      }
      if (i >= len || !isDigit(input.charCodeAt(i))) {
        return { ok: false, offset: i, reason: 'invalidNumber' };
      }
      while (i < len && isDigit(input.charCodeAt(i))) {
        i += 1;
      }
    }
  }

  return { ok: true, next: i };
}

function scanKeyword(
  input: string,
  start: number,
  keyword: string,
): ScanOutcome {
  for (let k = 1; k < keyword.length; k += 1) {
    if (start + k >= input.length) {
      return { ok: false, offset: input.length, reason: 'unexpectedEnd' };
    }
    if (input.charCodeAt(start + k) !== keyword.charCodeAt(k)) {
      return { ok: false, offset: start + k, reason: 'unexpectedToken' };
    }
  }
  return { ok: true, next: start + keyword.length };
}

type ParseExpect =
  'VALUE' | 'VALUE_OR_CLOSE' | 'KEY_OR_CLOSE' | 'KEY' | 'COLON' | 'AFTER_VALUE';

/**
 * Strict iterative RFC 8259 JSON validator that reports a deterministic 1-based
 * line, column, and reason code in every browser engine without relying on
 * engine-specific SyntaxError messages.
 */
export function validateJsonWithLocation(input: string): JsonValidationResult {
  const len = input.length;
  const stack: number[] = [];
  let i = 0;
  let expect: ParseExpect = 'VALUE';

  const fail = (
    offset: number,
    reason: JsonErrorReason,
  ): JsonValidationResult => ({
    valid: false,
    location: offsetToLineColumn(input, offset),
    reason,
  });

  const skipWs = (): void => {
    while (i < len && isJsonWhitespace(input.charCodeAt(i))) {
      i += 1;
    }
  };

  while (true) {
    skipWs();

    if (expect === 'AFTER_VALUE') {
      if (stack.length === 0) {
        if (i < len) return fail(i, 'trailingCharacters');
        return { valid: true };
      }
      if (i >= len) return fail(i, 'missingBracket');

      const code = input.charCodeAt(i);
      const top = stack[stack.length - 1];
      if (code === 0x2c) {
        i += 1;
        expect = top === OPEN_BRACE ? 'KEY' : 'VALUE';
        continue;
      }
      if (code === CLOSE_BRACE) {
        if (top !== OPEN_BRACE) return fail(i, 'mismatchedBracket');
        stack.pop();
        i += 1;
        continue;
      }
      if (code === CLOSE_BRACKET) {
        if (top !== OPEN_BRACKET) return fail(i, 'mismatchedBracket');
        stack.pop();
        i += 1;
        continue;
      }
      return fail(i, 'unexpectedToken');
    }

    if (expect === 'KEY_OR_CLOSE') {
      if (i >= len) return fail(i, 'missingBracket');
      const code = input.charCodeAt(i);
      if (code === CLOSE_BRACE) {
        stack.pop();
        i += 1;
        expect = 'AFTER_VALUE';
        continue;
      }
      if (code === CLOSE_BRACKET) return fail(i, 'mismatchedBracket');
      if (code !== 0x22) return fail(i, 'unexpectedToken');
      const str = scanString(input, i);
      if (!str.ok) return fail(str.offset, str.reason);
      i = str.next;
      expect = 'COLON';
      continue;
    }

    if (expect === 'KEY') {
      if (i >= len) return fail(i, 'unexpectedEnd');
      const code = input.charCodeAt(i);
      if (code === CLOSE_BRACE) return fail(i, 'trailingComma');
      if (code === CLOSE_BRACKET) return fail(i, 'mismatchedBracket');
      if (code !== 0x22) return fail(i, 'unexpectedToken');
      const str = scanString(input, i);
      if (!str.ok) return fail(str.offset, str.reason);
      i = str.next;
      expect = 'COLON';
      continue;
    }

    if (expect === 'COLON') {
      if (i >= len) return fail(i, 'unexpectedEnd');
      if (input.charCodeAt(i) !== 0x3a) return fail(i, 'unexpectedToken');
      i += 1;
      expect = 'VALUE';
      continue;
    }

    if (expect === 'VALUE_OR_CLOSE') {
      if (i >= len) return fail(i, 'missingBracket');
      const code = input.charCodeAt(i);
      if (code === CLOSE_BRACKET) {
        stack.pop();
        i += 1;
        expect = 'AFTER_VALUE';
        continue;
      }
      if (code === CLOSE_BRACE) return fail(i, 'mismatchedBracket');
      // Fall through to VALUE parsing for the first array element.
    }

    if (i >= len) return fail(i, 'unexpectedEnd');
    const code = input.charCodeAt(i);

    if (code === OPEN_BRACE) {
      stack.push(OPEN_BRACE);
      i += 1;
      expect = 'KEY_OR_CLOSE';
      continue;
    }
    if (code === OPEN_BRACKET) {
      stack.push(OPEN_BRACKET);
      i += 1;
      expect = 'VALUE_OR_CLOSE';
      continue;
    }
    if (code === 0x22) {
      const str = scanString(input, i);
      if (!str.ok) return fail(str.offset, str.reason);
      i = str.next;
      expect = 'AFTER_VALUE';
      continue;
    }
    if (code === 0x2d || isDigit(code)) {
      const num = scanNumber(input, i);
      if (!num.ok) return fail(num.offset, num.reason);
      i = num.next;
      expect = 'AFTER_VALUE';
      continue;
    }
    if (code === 0x74) {
      const kw = scanKeyword(input, i, 'true');
      if (!kw.ok) return fail(kw.offset, kw.reason);
      i = kw.next;
      expect = 'AFTER_VALUE';
      continue;
    }
    if (code === 0x66) {
      const kw = scanKeyword(input, i, 'false');
      if (!kw.ok) return fail(kw.offset, kw.reason);
      i = kw.next;
      expect = 'AFTER_VALUE';
      continue;
    }
    if (code === 0x6e) {
      const kw = scanKeyword(input, i, 'null');
      if (!kw.ok) return fail(kw.offset, kw.reason);
      i = kw.next;
      expect = 'AFTER_VALUE';
      continue;
    }

    const top = stack.length > 0 ? stack[stack.length - 1] : 0;
    if (code === CLOSE_BRACKET && top === OPEN_BRACKET) {
      return fail(i, 'trailingComma');
    }
    if (code === CLOSE_BRACE && top === OPEN_BRACE) {
      return fail(i, 'missingValue');
    }
    if (code === 0x2c) {
      return fail(i, 'missingValue');
    }
    if (
      (code === CLOSE_BRACE && top === OPEN_BRACKET) ||
      (code === CLOSE_BRACKET && top === OPEN_BRACE)
    ) {
      return fail(i, 'mismatchedBracket');
    }

    return fail(i, 'unexpectedToken');
  }
}
