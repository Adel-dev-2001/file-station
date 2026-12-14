import { useDeferredValue, useMemo, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { isWithinTextInputLimit, TEXT_TOOL_LIMITS } from '@/lib/textLimits';
import { countTextStatsWithinLimit } from '@/lib/wordCount';

export function useWordCount() {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const isTooLarge = !isWithinTextInputLimit(text);
  const error = isTooLarge
    ? t('common.inputTooLarge', {
        max: TEXT_TOOL_LIMITS.maxInputChars.toLocaleString(locale),
      })
    : null;

  const { stats } = useMemo(
    () => countTextStatsWithinLimit(deferredText, locale),
    [deferredText, locale],
  );

  const clear = () => {
    setText('');
  };

  return {
    text,
    setText,
    error,
    ...stats,
    clear,
  };
}
