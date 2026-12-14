import { Eraser, Type } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { ToolHeader } from '@/components/ToolHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { TextArea } from '@/components/ui/TextArea';
import { useWordCount } from '@/hooks/useWordCount';
import { isLargeTextInput, TEXT_TOOL_LIMITS } from '@/lib/textLimits';
import { cn } from '@/lib/utils';

const STAT_FIELDS = [
  { key: 'words', labelKey: 'wordCount.words' },
  { key: 'chars', labelKey: 'wordCount.chars' },
  { key: 'charsNoSpaces', labelKey: 'wordCount.charsNoSpaces' },
  { key: 'sentences', labelKey: 'wordCount.sentences' },
  { key: 'paragraphs', labelKey: 'wordCount.paragraphs' },
] as const;

export default function WordCount() {
  const { t, i18n } = useTranslation();

  const {
    text,
    setText,
    error,
    words,
    chars,
    charsNoSpaces,
    sentences,
    paragraphs,
    clear,
  } = useWordCount();

  const values = { words, chars, charsNoSpaces, sentences, paragraphs };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 text-gray-900 dark:text-white">
      <ToolHeader
        icon={<Type className="h-8 w-8" />}
        iconClassName="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        title={t('wordCount.title')}
        description={t('wordCount.desc')}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {STAT_FIELDS.map(({ key, labelKey }, idx) => (
          <div
            key={key}
            className={cn(
              'flex flex-col items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-center',
              idx === 0 &&
                'col-span-2 border-indigo-500/40 bg-indigo-500/10 md:col-span-1',
            )}
          >
            <div
              data-testid={`word-count-${key}`}
              className="mb-1 text-3xl font-black tracking-tight text-gray-900 dark:text-white"
            >
              {values[key].toLocaleString(
                i18n.resolvedLanguage ?? i18n.language,
              )}
            </div>
            <div className="text-xs font-semibold tracking-wider text-indigo-800 uppercase dark:text-indigo-300">
              {t(labelKey)}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p
          id="word-count-error"
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-300"
        >
          {error}
        </p>
      )}

      {!error && isLargeTextInput(text) && (
        <p
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-300"
        >
          {t('common.largeInputWarning', {
            threshold: TEXT_TOOL_LIMITS.largeInputWarningChars.toLocaleString(
              i18n.resolvedLanguage ?? i18n.language,
            ),
          })}
        </p>
      )}

      <Card className="border-gray-200 bg-white dark:border-white/10 dark:bg-surface">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-white/5">
          <label
            htmlFor="word-count-input"
            className="text-xs font-semibold text-gray-700 dark:text-gray-300"
          >
            {t('wordCount.inputLabel')}
          </label>
          <button
            type="button"
            onClick={clear}
            disabled={!text}
            className="flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold text-gray-700 transition-colors hover:text-red-600 focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none disabled:opacity-50 disabled:hover:text-gray-700 dark:text-gray-300 dark:hover:text-red-400 dark:focus-visible:ring-indigo-400 dark:focus-visible:ring-offset-surface dark:disabled:hover:text-gray-300"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            <span className="ms-1">{t('wordCount.clearBtn')}</span>
          </button>
        </div>
        <CardContent className="relative flex min-h-96 flex-col p-6">
          <TextArea
            id="word-count-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('wordCount.inputPlaceholder')}
            invalid={Boolean(error)}
            aria-describedby={error ? 'word-count-error' : undefined}
            disableWrapOnLargeInput
            focusClassName="focus-visible:border-indigo-600 focus-visible:ring-indigo-600 dark:focus-visible:border-indigo-400 dark:focus-visible:ring-indigo-400"
            className="h-full min-h-88 resize-y p-4 text-lg leading-relaxed"
            dir="auto"
          />
        </CardContent>
      </Card>
    </div>
  );
}
