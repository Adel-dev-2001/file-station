export function isJsonWhitespace(code: number): boolean {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
}

function isJsonDelimiter(code: number): boolean {
  return (
    code === 0x20 ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0d ||
    code === 0x7b || // {
    code === 0x7d || // }
    code === 0x5b || // [
    code === 0x5d || // ]
    code === 0x3a || // :
    code === 0x2c // ,
  );
}

function scanStringEnd(input: string, start: number, len: number): number {
  let i = start + 1;
  while (i < len) {
    const code = input.charCodeAt(i);
    if (code === 0x5c) {
      // Backslash escapes the next character (including \" or \\).
      i += 2;
    } else if (code === 0x22) {
      return i + 1;
    } else {
      i += 1;
    }
  }
  return len;
}

function minifyValidJson(input: string): string {
  const len = input.length;
  let out = '';
  let chunkStart = 0;
  let i = 0;

  while (i < len) {
    const code = input.charCodeAt(i);
    if (code === 0x22) {
      i = scanStringEnd(input, i, len);
    } else if (isJsonWhitespace(code)) {
      if (i > chunkStart) {
        out += input.slice(chunkStart, i);
      }
      i += 1;
      while (i < len && isJsonWhitespace(input.charCodeAt(i))) {
        i += 1;
      }
      chunkStart = i;
    } else {
      i += 1;
    }
  }

  if (chunkStart === 0) {
    return input;
  }
  if (chunkStart < len) {
    out += input.slice(chunkStart, len);
  }
  return out;
}

/**
 * Validates JSON with native JSON.parse, then re-emits in a single pass with no
 * intermediate token objects so big integers, trailing decimal zeros, exponents,
 * -0, duplicate keys, and string escapes are preserved verbatim.
 */
export function formatJsonLossless(
  input: string,
  options: { minify?: boolean; indent?: number } = {},
): string {
  JSON.parse(input);

  const { minify = false, indent = 2 } = options;
  if (minify) {
    return minifyValidJson(input);
  }

  const len = input.length;
  const indentUnit = ' '.repeat(indent);
  const newlineIndents: string[] = ['\n'];
  const commaIndents: string[] = [',\n'];

  const getNewlineIndent = (depth: number): string => {
    let cached = newlineIndents[depth];
    if (cached === undefined) {
      cached = `\n${indentUnit.repeat(depth)}`;
      newlineIndents[depth] = cached;
      commaIndents[depth] = `,${cached}`;
    }
    return cached;
  };

  let out = '';
  let depth = 0;
  let i = 0;

  while (i < len) {
    const code = input.charCodeAt(i);
    if (isJsonWhitespace(code)) {
      i += 1;
      continue;
    }

    if (code === 0x7b || code === 0x5b) {
      const closingCode = code === 0x7b ? 0x7d : 0x5d;
      let next = i + 1;
      while (next < len && isJsonWhitespace(input.charCodeAt(next))) {
        next += 1;
      }
      if (next < len && input.charCodeAt(next) === closingCode) {
        out += code === 0x7b ? '{}' : '[]';
        i = next + 1;
        continue;
      }
      depth += 1;
      out += (code === 0x7b ? '{' : '[') + getNewlineIndent(depth);
      i = next;
      continue;
    }

    if (code === 0x7d || code === 0x5d) {
      depth -= 1;
      out += getNewlineIndent(depth) + (code === 0x7d ? '}' : ']');
      i += 1;
      continue;
    }

    if (code === 0x3a) {
      out += ': ';
      i += 1;
      continue;
    }

    if (code === 0x2c) {
      getNewlineIndent(depth);
      out += commaIndents[depth];
      i += 1;
      continue;
    }

    if (code === 0x22) {
      const end = scanStringEnd(input, i, len);
      out += input.slice(i, end);
      i = end;
      continue;
    }

    const start = i;
    i += 1;
    while (i < len && !isJsonDelimiter(input.charCodeAt(i))) {
      i += 1;
    }
    out += input.slice(start, i);
  }

  return out;
}
