import { useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import {
  getDisplayPreview,
  isWithinTextInputLimit,
  TEXT_TOOL_LIMITS,
} from '@/lib/textLimits';
import { downloadBlob } from '@/services/downloadService';

import { useCopyToClipboard } from './useCopyToClipboard';

export function useUrlTool() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const { isCopied, copyFailed, copy } = useCopyToClipboard();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const result = useMemo(() => {
    if (!input) {
      return { value: '', isError: false };
    }
    if (!isWithinTextInputLimit(input)) {
      return {
        value: t('common.inputTooLarge', {
          max: TEXT_TOOL_LIMITS.maxInputChars.toLocaleString(locale),
        }),
        isError: true,
      };
    }
    try {
      if (mode === 'encode') {
        return { value: encodeURIComponent(input), isError: false };
      }
      return { value: decodeURIComponent(input), isError: false };
    } catch {
      return { value: t('urlTool.errorDecode'), isError: true };
    }
  }, [input, locale, mode, t]);

  const preview = useMemo(
    () =>
      result.isError
        ? {
            displayText: result.value,
            isTruncated: false,
            totalChars: result.value.length,
            displayedChars: result.value.length,
          }
        : getDisplayPreview(result.value),
    [result],
  );

  const toggleMode = () => {
    setMode((m) => (m === 'encode' ? 'decode' : 'encode'));
    setInput('');
  };

  const downloadOutput = () => {
    if (!result.value || result.isError) return;
    const blob = new Blob([result.value], { type: 'text/plain;charset=utf-8' });
    downloadBlob(
      blob,
      mode === 'encode' ? 'url-encoded.txt' : 'url-decoded.txt',
    );
  };

  return {
    mode,
    setMode,
    input,
    setInput,
    output: result.value,
    isError: result.isError,
    preview,
    isCopied,
    copyFailed,
    copy,
    downloadOutput,
    toggleMode,
  };
}
