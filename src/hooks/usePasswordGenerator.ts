import { useState } from 'react';

import { generatePassword } from '@/services/passwordService';

import { useCopyToClipboard } from './useCopyToClipboard';

import type { PasswordOptions } from '@/services/passwordService';

const DEFAULT_LENGTH = 16;
const DEFAULT_OPTIONS: PasswordOptions = {
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

export function usePasswordGenerator() {
  const [length, setLengthState] = useState(DEFAULT_LENGTH);
  const [options, setOptionsState] = useState<PasswordOptions>(DEFAULT_OPTIONS);
  const [password, setPassword] = useState(() =>
    generatePassword(DEFAULT_LENGTH, DEFAULT_OPTIONS),
  );
  const { isCopied, copyFailed, copy } = useCopyToClipboard();

  const regenerate = (nextLength = length, nextOptions = options) => {
    setPassword(generatePassword(nextLength, nextOptions));
  };

  const setLength = (nextLength: number) => {
    setLengthState(nextLength);
    regenerate(nextLength, options);
  };

  const setOption = (key: keyof PasswordOptions, value: boolean) => {
    const nextOptions = { ...options, [key]: value };
    setOptionsState(nextOptions);
    regenerate(length, nextOptions);
  };

  const handleCopy = () => {
    if (password) {
      copy(password);
    }
  };

  return {
    password,
    length,
    setLength,
    incUpper: options.uppercase,
    setIncUpper: (v: boolean) => setOption('uppercase', v),
    incLower: options.lowercase,
    setIncLower: (v: boolean) => setOption('lowercase', v),
    incNumbers: options.numbers,
    setIncNumbers: (v: boolean) => setOption('numbers', v),
    incSymbols: options.symbols,
    setIncSymbols: (v: boolean) => setOption('symbols', v),
    isCopied,
    copyFailed,
    generate: () => regenerate(),
    handleCopy,
  };
}
