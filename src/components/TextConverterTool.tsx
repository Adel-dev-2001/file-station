import { ArrowRightLeft, CheckCircle2, Copy, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { ToolHeader } from '@/components/ToolHeader';
import { Card, CardContent } from '@/components/ui/Card';
import { TextArea } from '@/components/ui/TextArea';
import { isLargeTextInput, TEXT_TOOL_LIMITS } from '@/lib/textLimits';
import { cn } from '@/lib/utils';

import type { DisplayPreview } from '@/lib/textLimits';
import type { ReactNode } from 'react';

export type TextConverterMode = 'encode' | 'decode';
export type TextConverterAccent = 'cyan' | 'blue';

export interface TextConverterState {
  mode: TextConverterMode;
  setMode: (mode: TextConverterMode) => void;
  input: string;
  setInput: (value: string) => void;
  output: string;
  isError: boolean;
  preview: DisplayPreview;
  isCopied: boolean;
  copyFailed: boolean;
  copy: (text: string) => void;
  downloadOutput: () => void;
  toggleMode: () => void;
}

export interface TextConverterLabels {
  title: string;
  description: string;
  modeEncode: string;
  modeDecode: string;
  inputLabel: string;
  inputPlaceholder: string;
  outputLabel: string;
  outputPlaceholder: string;
  copyBtn: string;
  copied: string;
  swapMode: string;
}

export interface TextConverterToolProps {
  idPrefix: string;
  icon: ReactNode;
  accent: TextConverterAccent;
  labels: TextConverterLabels;
  state: TextConverterState;
}

const ACCENT_STYLES: Record<
  TextConverterAccent,
  {
    headerIcon: string;
    activeMode: string;
    focus: string;
    swapBtn: string;
    actionHover: string;
  }
> = {
  cyan: {
    headerIcon: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
    activeMode: 'bg-cyan-700 text-white shadow-md hover:bg-cyan-800',
    focus:
      'focus-visible:border-cyan-600 focus-visible:ring-cyan-600 dark:focus-visible:border-cyan-400 dark:focus-visible:ring-cyan-400',
    swapBtn: 'text-cyan-700 dark:text-cyan-400',
    actionHover: 'hover:text-cyan-700 dark:hover:text-cyan-400',
  },
  blue: {
    headerIcon: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    activeMode: 'bg-blue-600 text-white shadow-md hover:bg-blue-700',
    focus:
      'focus-visible:border-blue-600 focus-visible:ring-blue-600 dark:focus-visible:border-blue-400 dark:focus-visible:ring-blue-400',
    swapBtn: 'text-blue-600 dark:text-blue-400',
    actionHover: 'hover:text-blue-600 dark:hover:text-blue-400',
  },
};

export function TextConverterTool({
  idPrefix,
  icon,
  accent,
  labels,
  state,
}: TextConverterToolProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const styles = ACCENT_STYLES[accent];
  const {
    mode,
    setMode,
    input,
    setInput,
    output,
    isError: error,
    preview,
    isCopied,
    copyFailed,
    copy,
    downloadOutput,
    toggleMode,
  } = state;

  const inputId = `${idPrefix}-input`;
  const outputLabelId = `${idPrefix}-output-label`;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 text-gray-900 dark:text-white">
      <ToolHeader
        icon={icon}
        iconClassName={styles.headerIcon}
        title={labels.title}
        description={labels.description}
      />

      <div className="flex justify-center">
        <div
          role="group"
          aria-label={labels.title}
          className="flex rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-white/10 dark:bg-white/5"
        >
          <button
            type="button"
            aria-pressed={mode === 'encode'}
            onClick={() => setMode('encode')}
            className={cn(
              'rounded-lg px-6 py-2 font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-100 focus-visible:outline-none dark:focus-visible:ring-offset-surface',
              styles.focus,
              mode === 'encode'
                ? styles.activeMode
                : 'text-gray-700 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
            )}
          >
            {labels.modeEncode}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'decode'}
            onClick={() => setMode('decode')}
            className={cn(
              'rounded-lg px-6 py-2 font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-100 focus-visible:outline-none dark:focus-visible:ring-offset-surface',
              styles.focus,
              mode === 'decode'
                ? styles.activeMode
                : 'text-gray-700 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
            )}
          >
            {labels.modeDecode}
          </button>
        </div>
      </div>

      <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-6">
        <Card className="h-full border-gray-200 bg-white dark:border-white/10 dark:bg-surface">
          <CardContent className="relative flex h-full flex-col pt-6">
            <label
              htmlFor={inputId}
              className="mb-3 block text-sm font-bold text-gray-700 dark:text-gray-300"
            >
              {labels.inputLabel}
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
              id={inputId}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={labels.inputPlaceholder}
              disableWrapOnLargeInput
              focusClassName={styles.focus}
              className="min-h-48 flex-1 resize-none font-mono text-sm sm:text-base"
              dir="auto"
              spellCheck={false}
            />
          </CardContent>
        </Card>

        <div className="flex justify-center py-4 md:py-0">
          <button
            type="button"
            onClick={toggleMode}
            aria-label={labels.swapMode}
            title={labels.swapMode}
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-gray-100 shadow-lg transition-colors hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-50 focus-visible:outline-none dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 dark:focus-visible:ring-offset-page',
              styles.focus,
              styles.swapBtn,
            )}
          >
            <ArrowRightLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <Card
          className={cn(
            'h-full border-gray-200 dark:border-white/10',
            error
              ? 'border-red-500/30 bg-red-500/5'
              : 'bg-white dark:bg-surface',
          )}
        >
          <CardContent className="relative flex h-full flex-col pt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span
                id={outputLabelId}
                className="block text-sm font-bold text-gray-700 dark:text-gray-300"
              >
                {labels.outputLabel}
              </span>
              {output && !error && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadOutput}
                    className={cn(
                      'flex items-center rounded-lg px-2 py-1 text-xs font-semibold text-gray-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:text-gray-300 dark:focus-visible:ring-offset-surface',
                      styles.focus,
                      styles.actionHover,
                    )}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span className="ms-1">{t('common.downloadBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(output)}
                    className={cn(
                      'flex items-center rounded-lg px-2 py-1 text-xs font-semibold text-gray-700 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:text-gray-300 dark:focus-visible:ring-offset-surface',
                      styles.focus,
                      styles.actionHover,
                    )}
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
                      {isCopied ? labels.copied : labels.copyBtn}
                    </span>
                  </button>
                </div>
              )}
            </div>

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
              role={error ? 'alert' : 'group'}
              aria-labelledby={outputLabelId}
              className={cn(
                'max-h-96 min-h-48 flex-1 overflow-auto font-mono break-all whitespace-pre-wrap',
                error
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-gray-800 dark:text-gray-200',
              )}
              dir={
                mode === 'decode' || error || !preview.displayText
                  ? 'auto'
                  : 'ltr'
              }
            >
              {preview.displayText || (
                <span className="font-sans text-gray-600 italic dark:text-gray-400">
                  {labels.outputPlaceholder}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
