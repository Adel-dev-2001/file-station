export const PASSWORD_LENGTH_MIN = 6;
export const PASSWORD_LENGTH_MAX = 64;

export interface PasswordOptions {
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export const CHARACTER_SETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-=',
} as const;

type RandomSource = Pick<Crypto, 'getRandomValues'>;

/** Uses rejection sampling so character selection has no modulo bias. */
export function randomInt(
  maxExclusive: number,
  cryptoSource: RandomSource = globalThis.crypto,
): number {
  if (
    !Number.isInteger(maxExclusive) ||
    maxExclusive < 1 ||
    maxExclusive > 0x1_0000_0000
  ) {
    throw new RangeError('maxExclusive must be an integer between 1 and 2^32');
  }

  const range = 0x1_0000_0000;
  const limit = Math.floor(range / maxExclusive) * maxExclusive;
  const sample = new Uint32Array(1);
  do {
    cryptoSource.getRandomValues(sample);
  } while (sample[0] >= limit);

  return sample[0] % maxExclusive;
}

export function generatePassword(
  length: number,
  options: PasswordOptions,
  cryptoSource: RandomSource = globalThis.crypto,
): string {
  if (
    !Number.isInteger(length) ||
    length < PASSWORD_LENGTH_MIN ||
    length > PASSWORD_LENGTH_MAX
  ) {
    return '';
  }

  const groups: string[] = [];
  if (options.uppercase) groups.push(CHARACTER_SETS.uppercase);
  if (options.lowercase) groups.push(CHARACTER_SETS.lowercase);
  if (options.numbers) groups.push(CHARACTER_SETS.numbers);
  if (options.symbols) groups.push(CHARACTER_SETS.symbols);

  if (groups.length === 0 || groups.length > length) {
    return '';
  }

  const allCharacters = groups.join('');
  const characters = groups.map(
    (group) => group[randomInt(group.length, cryptoSource)],
  );

  while (characters.length < length) {
    characters.push(
      allCharacters[randomInt(allCharacters.length, cryptoSource)],
    );
  }

  // Fisher-Yates shuffle prevents predictable positions for the required character groups.
  for (let i = characters.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, cryptoSource);
    [characters[i], characters[j]] = [characters[j], characters[i]];
  }

  return characters.join('');
}
