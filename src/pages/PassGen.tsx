import { CheckCircle2, Copy, KeyRound, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { usePasswordGenerator } from '@/hooks/usePasswordGenerator';
import { cn } from '@/lib/utils';
import {
  PASSWORD_LENGTH_MAX,
  PASSWORD_LENGTH_MIN,
} from '@/services/passwordService';

const PASSWORD_OPTION_FIELDS = [
  { id: 'pass-upper', key: 'uppercase', labelKey: 'passGen.uppercase' },
  { id: 'pass-lower', key: 'lowercase', labelKey: 'passGen.lowercase' },
  { id: 'pass-num', key: 'numbers', labelKey: 'passGen.numbers' },
  { id: 'pass-sym', key: 'symbols', labelKey: 'passGen.symbols' },
] as const;

export default function PassGen() {
  const { t } = useTranslation();

  const {
    password,
    length,
    setLength,
    incUpper,
    setIncUpper,
    incLower,
    setIncLower,
    incNumbers,
    setIncNumbers,
    incSymbols,
    setIncSymbols,
    isCopied,
    copyFailed,
    generate,
    handleCopy,
  } = usePasswordGenerator();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 text-gray-900 dark:text-white">
      <ToolHeader
        icon={<KeyRound className="h-8 w-8" />}
        iconClassName="bg-red-500/10 text-red-600 dark:text-red-400"
        title={t('passGen.title')}
        description={t('passGen.desc')}
      />

      <Card className="border-gray-200 bg-white dark:border-white/10 dark:bg-surface">
        <CardContent className="space-y-8 pt-6">
          <div
            className={cn(
              'flex items-center justify-between gap-4 rounded-xl border p-4 sm:p-5',
              password
                ? 'border-red-500/30 bg-red-500/5 text-gray-900 dark:text-white'
                : 'border-gray-200 bg-gray-100 text-gray-600 dark:border-white/10 dark:bg-white/5 dark:text-gray-400',
            )}
          >
            <div
              data-testid="generated-password"
              className="min-w-0 flex-1 font-mono text-xl tracking-wider break-all select-all sm:text-2xl"
              dir={password ? 'ltr' : 'auto'}
              role={!password ? 'alert' : undefined}
            >
              {password || t('passGen.noGroupSelected')}
            </div>

            {password && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  title={t('passGen.regenerateBtn')}
                  aria-label={t('passGen.regenerateBtn')}
                  onClick={generate}
                  className="rounded-lg bg-gray-200/80 p-2 text-gray-700 transition-colors hover:bg-gray-300 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/20 dark:hover:text-white dark:focus-visible:ring-offset-surface"
                >
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title={t('passGen.copyBtn')}
                  aria-label={
                    isCopied ? t('passGen.copied') : t('passGen.copyBtn')
                  }
                  onClick={handleCopy}
                  className="rounded-lg bg-gray-200/80 p-2 text-gray-700 transition-colors hover:bg-gray-300 hover:text-emerald-700 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/20 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-surface"
                >
                  {isCopied ? (
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <span className="sr-only" aria-live="polite">
                  {isCopied ? t('passGen.copied') : ''}
                </span>
              </div>
            )}
          </div>

          {copyFailed && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300"
            >
              {t('common.copyFailed')}
            </p>
          )}

          <div className="space-y-6">
            <div>
              <div className="mb-4 flex justify-between">
                <label
                  htmlFor="password-length"
                  className="text-sm font-bold text-gray-700 dark:text-gray-300"
                >
                  {t('passGen.length')}
                </label>
                <span className="rounded bg-red-500/10 px-2 py-0.5 text-sm font-bold text-red-700 dark:text-red-400">
                  {length}
                </span>
              </div>
              <RangeSlider
                id="password-length"
                min={PASSWORD_LENGTH_MIN}
                max={PASSWORD_LENGTH_MAX}
                value={length}
                onChange={setLength}
                accent="red"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {PASSWORD_OPTION_FIELDS.map(({ id, key, labelKey }) => {
                const stateMap = {
                  uppercase: [incUpper, setIncUpper],
                  lowercase: [incLower, setIncLower],
                  numbers: [incNumbers, setIncNumbers],
                  symbols: [incSymbols, setIncSymbols],
                } as const;
                const [checked, setChecked] = stateMap[key];
                return (
                  <label
                    key={id}
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 bg-gray-100 p-3 transition-colors hover:bg-gray-200/70 dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <input
                      id={id}
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => setChecked(e.target.checked)}
                      className="h-5 w-5 cursor-pointer rounded accent-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                    />
                    <span className="text-sm font-semibold text-gray-700 select-none dark:text-gray-300">
                      {t(labelKey)}
                    </span>
                  </label>
                );
              })}
            </div>

            <Button
              onClick={generate}
              disabled={!incUpper && !incLower && !incNumbers && !incSymbols}
              className="w-full bg-red-600 py-6 text-lg font-bold text-white hover:bg-red-700"
            >
              {t('passGen.generateBtn')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
