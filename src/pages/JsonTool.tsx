import { Braces, Check, CheckCircle2, Copy, Download, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { TextArea } from '@/components/ui/TextArea';
import { useJsonTool } from '@/hooks/useJsonTool';
import { isLargeTextInput, TEXT_TOOL_LIMITS } from '@/lib/textLimits';
import { cn } from '@/lib/utils';

export default function JsonTool() {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  const {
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
  } = useJsonTool();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 text-gray-900 dark:text-white">
      <ToolHeader
        icon={<Braces className="h-8 w-8" />}
        iconClassName="bg-yellow-500/10 text-yellow-700 dark:text-yellow-500"
        title={t('jsonTool.title')}
        description={t('jsonTool.desc')}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex h-full flex-col border-gray-200 bg-white dark:border-white/10 dark:bg-surface">
          <CardContent className="relative flex min-h-96 flex-1 flex-col pt-6">
            <label
              htmlFor="json-input"
              className="mb-3 block text-sm font-bold text-gray-700 dark:text-gray-300"
            >
              {t('jsonTool.inputLabel')}
            </label>
            {isLargeTextInput(input) && (
              <p
                role="status"
                className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-300"
              >
                {t('common.largeInputWarning', {
                  threshold:
                    TEXT_TOOL_LIMITS.largeInputWarningChars.toLocaleString(
                      locale,
                    ),
                })}
              </p>
            )}
            <TextArea
              id="json-input"
              value={input}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={t('jsonTool.inputPlaceholder')}
              disableWrapOnLargeInput
              focusClassName="focus-visible:border-amber-600 focus-visible:ring-amber-600 dark:focus-visible:border-amber-400 dark:focus-visible:ring-amber-400"
              className="min-h-80 flex-1 resize-none font-mono text-sm leading-relaxed sm:text-base"
              dir="ltr"
              spellCheck={false}
            />
          </CardContent>
          <div className="flex flex-wrap gap-3 border-t border-gray-200 bg-gray-100 px-6 py-4 sm:flex-nowrap dark:border-white/5 dark:bg-white/5">
            <Button
              onClick={() => processJson(false)}
              className="flex-1 bg-amber-700 font-semibold text-white hover:bg-amber-800"
            >
              {t('jsonTool.formatBtn')}
            </Button>
            <Button
              onClick={() => processJson(true)}
              variant="outline"
              className="flex-1 border-gray-200 text-gray-900 hover:bg-gray-100 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
            >
              {t('jsonTool.minifyBtn')}
            </Button>
          </div>
        </Card>

        <Card
          className={cn(
            'flex h-full flex-col border-gray-200 dark:border-white/10',
            isValid === false ? 'bg-red-500/5' : 'bg-white dark:bg-surface',
          )}
        >
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4',
              isValid === false
                ? 'border-red-500/20'
                : 'border-gray-200 dark:border-white/5',
            )}
          >
            <div
              className="flex items-center gap-2"
              aria-live={isValid === false ? undefined : 'polite'}
            >
              {isValid === true && (
                <span className="flex items-center text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  <Check className="me-1 h-4 w-4" aria-hidden="true" />{' '}
                  {t('jsonTool.valid')}
                </span>
              )}
              {isValid === false && (
                <span
                  role="alert"
                  className="flex items-center text-sm font-bold text-red-700 dark:text-red-400"
                >
                  <X className="me-1 h-4 w-4" aria-hidden="true" />{' '}
                  {t('jsonTool.error')}
                </span>
              )}
              {isValid === null && (
                <span className="text-sm font-bold text-gray-600 dark:text-gray-400">
                  {t('jsonTool.outputLabel')}
                </span>
              )}
            </div>
            {isValid === true && output && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadOutput}
                  className="flex items-center rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-amber-700 focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:bg-white/5 dark:text-gray-300 dark:hover:text-yellow-400 dark:focus-visible:ring-amber-400 dark:focus-visible:ring-offset-surface"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span className="ms-1">{t('common.downloadBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => copy(output)}
                  className="flex items-center rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-amber-700 focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:bg-white/5 dark:text-gray-300 dark:hover:text-yellow-400 dark:focus-visible:ring-amber-400 dark:focus-visible:ring-offset-surface"
                >
                  {isCopied ? (
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="ms-1" aria-live="polite">
                    {isCopied ? t('jsonTool.copied') : t('jsonTool.copyBtn')}
                  </span>
                </button>
              </div>
            )}
          </div>
          <CardContent className="relative flex max-h-96 min-h-96 flex-1 flex-col overflow-auto pt-4">
            {copyFailed && (
              <p
                role="alert"
                className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300"
              >
                {t('common.copyFailed')}
              </p>
            )}

            {preview.isTruncated && (
              <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-300">
                {t('common.outputTruncated', {
                  shown: preview.displayedChars.toLocaleString(locale),
                  total: preview.totalChars.toLocaleString(locale),
                })}
              </p>
            )}
            <div
              data-testid="json-output"
              role={isValid === false ? 'alert' : 'group'}
              aria-label={t('jsonTool.outputLabel')}
              className={cn(
                'ps-1 font-mono text-sm leading-relaxed break-all whitespace-pre-wrap sm:text-base',
                isValid === false
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-emerald-800 dark:text-emerald-400',
              )}
              dir={isValid === false ? 'auto' : 'ltr'}
            >
              {preview.displayText}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
