import { useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { validateJsonWithLocation } from '@/lib/jsonError';
import { formatJsonLossless } from '@/lib/jsonFormat';
import {
  getDisplayPreview,
  isWithinTextInputLimit,
  TEXT_TOOL_LIMITS,
} from '@/lib/textLimits';
import { downloadBlob } from '@/services/downloadService';

import { useCopyToClipboard } from './useCopyToClipboard';

import type { JsonErrorReason } from '@/lib/jsonError';
import type { TFunction } from 'i18next';

function translateJsonErrorReason(
  t: TFunction,
  reason: JsonErrorReason,
): string {
  switch (reason) {
    case 'missingValue':
      return t('jsonTool.reasonMissingValue');
    case 'trailingComma':
      return t('jsonTool.reasonTrailingComma');
    case 'unexpectedToken':
      return t('jsonTool.reasonUnexpectedToken');
    case 'mismatchedBracket':
      return t('jsonTool.reasonMismatchedBracket');
    case 'missingBracket':
      return t('jsonTool.reasonMissingBracket');
    case 'unterminatedString':
      return t('jsonTool.reasonUnterminatedString');
    case 'invalidEscape':
      return t('jsonTool.reasonInvalidEscape');
    case 'controlCharacter':
      return t('jsonTool.reasonControlCharacter');
    case 'invalidNumber':
      return t('jsonTool.reasonInvalidNumber');
    case 'trailingCharacters':
      return t('jsonTool.reasonTrailingCharacters');
    case 'unexpectedEnd':
      return t('jsonTool.reasonUnexpectedEnd');
  }
}

export function useJsonTool() {
  const { t, i18n } = useTranslation();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const { isCopied, copyFailed, copy } = useCopyToClipboard();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const preview = useMemo(
    () =>
      isValid === false
        ? {
            displayText: output,
            isTruncated: false,
            totalChars: output.length,
            displayedChars: output.length,
          }
        : getDisplayPreview(output),
    [isValid, output],
  );

  const processJson = (minify: boolean) => {
    if (!input) {
      setIsValid(null);
      setOutput('');
      return;
    }

    if (!isWithinTextInputLimit(input)) {
      setIsValid(false);
      setOutput(
        t('common.inputTooLarge', {
          max: TEXT_TOOL_LIMITS.maxInputChars.toLocaleString(locale),
        }),
      );
      return;
    }

    try {
      const formatted = formatJsonLossless(input, { minify });
      setIsValid(true);
      setOutput(formatted);
    } catch {
      const check = validateJsonWithLocation(input);
      const location = check.valid ? { line: 1, column: 1 } : check.location;
      const reason = check.valid ? 'unexpectedToken' : check.reason;
      setIsValid(false);
      setOutput(
        t('jsonTool.errorWithPosition', {
          line: location.line,
          column: location.column,
          reason: translateJsonErrorReason(t, reason),
        }),
      );
    }
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    // Clear stale validation state and output whenever the input changes.
    setIsValid(null);
    setOutput('');
  };

  const downloadOutput = () => {
    if (!output || isValid !== true) return;
    const blob = new Blob([output], {
      type: 'application/json;charset=utf-8',
    });
    downloadBlob(blob, 'formatted.json');
  };

  return {
    input,
    handleInputChange,
    output,
    preview,
    isValid,
    isCopied,
    copyFailed,
    copy,
    downloadOutput,
    processJson,
  };
}
