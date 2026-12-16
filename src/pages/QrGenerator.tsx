import { useRef, useState } from 'react';

import { AlertTriangle, Download, QrCode, Settings } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useTranslation } from 'react-i18next';

import { QrCanvasErrorBoundary } from '@/components/QrCanvasErrorBoundary';
import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { TextArea } from '@/components/ui/TextArea';
import { hasQrContrastIssue } from '@/lib/color';
import {
  getQrCapacityStatus,
  QR_DEFAULT_LEVEL,
  QR_DEFAULT_SIZE,
  QR_MARGIN_SIZE,
  QR_SIZE_MAX,
  QR_SIZE_MIN,
  QR_SIZE_STEP,
} from '@/lib/qr';
import { cn } from '@/lib/utils';
import { downloadCanvas } from '@/services/downloadService';

export default function QrGenerator() {
  const { t, i18n } = useTranslation();

  const [text, setText] = useState('');
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState(QR_DEFAULT_SIZE);

  const qrRef = useRef<HTMLDivElement>(null);
  const contrastWarning = hasQrContrastIssue(fgColor, bgColor);
  const capacity = getQrCapacityStatus(text, QR_DEFAULT_LEVEL);
  const canRenderQr = Boolean(text.trim()) && capacity.isWithinCapacity;
  const locale = i18n.resolvedLanguage ?? i18n.language;
  const formattedUsed = capacity.used.toLocaleString(locale);
  const formattedMax = capacity.max.toLocaleString(locale);
  const capacityCounterLabel =
    capacity.unit === 'chars'
      ? t('qrGenerator.charCount', { used: formattedUsed, max: formattedMax })
      : t('qrGenerator.byteCount', { used: formattedUsed, max: formattedMax });
  const capacityErrorLabel =
    capacity.unit === 'chars'
      ? t('qrGenerator.tooLongChars', { max: formattedMax })
      : t('qrGenerator.tooLong', { max: formattedMax });

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (canvas && canRenderQr) {
      downloadCanvas(canvas, 'qrcode.png');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 text-gray-900 dark:text-white">
      <ToolHeader
        icon={<QrCode className="h-8 w-8" />}
        iconClassName="bg-pink-500/10 text-pink-600 dark:text-pink-400"
        title={t('qrGenerator.title')}
        description={t('qrGenerator.desc')}
      />

      <div className="grid items-start gap-8 md:grid-cols-2">
        <Card className="h-full">
          <CardContent className="space-y-6 pt-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="qr-input"
                  className="block text-sm font-semibold text-gray-700 dark:text-gray-300"
                >
                  {t('qrGenerator.inputLabel')}
                </label>
                <span
                  className={cn(
                    'text-xs font-semibold tabular-nums',
                    capacity.isWithinCapacity
                      ? 'text-gray-600 dark:text-gray-400'
                      : 'text-red-700 dark:text-red-400',
                  )}
                >
                  {capacityCounterLabel}
                </span>
              </div>
              <TextArea
                id="qr-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('qrGenerator.inputPlaceholder')}
                invalid={!capacity.isWithinCapacity}
                aria-describedby={
                  !capacity.isWithinCapacity ? 'qr-capacity-error' : undefined
                }
                focusClassName="focus-visible:border-pink-600 focus-visible:ring-pink-600 dark:focus-visible:border-pink-400 dark:focus-visible:ring-pink-400"
                className="min-h-32 resize-y"
                dir="auto"
              />
              {!capacity.isWithinCapacity && (
                <p
                  id="qr-capacity-error"
                  role="alert"
                  className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-800 dark:text-red-300"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{capacityErrorLabel}</span>
                </p>
              )}
            </div>

            <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-white/5 dark:bg-white/5">
              <h2 className="mb-4 flex items-center text-lg font-bold">
                <Settings
                  className="me-2 h-5 w-5 text-gray-600 dark:text-gray-400"
                  aria-hidden="true"
                />
                {t('common.settings')}
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="qr-fg-color"
                    className="text-sm font-semibold text-gray-700 dark:text-gray-300"
                  >
                    {t('qrGenerator.color')}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="qr-fg-color"
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-100 focus-visible:outline-none dark:focus-visible:ring-pink-400 dark:focus-visible:ring-offset-surface"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label
                    htmlFor="qr-bg-color"
                    className="text-sm font-semibold text-gray-700 dark:text-gray-300"
                  >
                    {t('qrGenerator.bgColor')}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="qr-bg-color"
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-100 focus-visible:outline-none dark:focus-visible:ring-pink-400 dark:focus-visible:ring-offset-surface"
                    />
                  </div>
                </div>

                {contrastWarning && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-300"
                  >
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('qrGenerator.contrastWarning')}</span>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex justify-between">
                    <label
                      htmlFor="qr-size"
                      className="text-sm font-semibold text-gray-700 dark:text-gray-300"
                    >
                      {t('qrGenerator.size')}
                    </label>
                    <span className="text-sm font-bold text-pink-700 dark:text-pink-400">
                      {size} {t('common.units.px')}
                    </span>
                  </div>
                  <RangeSlider
                    id="qr-size"
                    min={QR_SIZE_MIN}
                    max={QR_SIZE_MAX}
                    step={QR_SIZE_STEP}
                    value={size}
                    onChange={setSize}
                    accent="pink"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col items-center justify-center border-2 border-dashed border-gray-200 bg-white dark:border-white/10 dark:bg-surface">
          <CardContent className="flex w-full flex-1 flex-col items-center justify-center space-y-8 pt-6">
            {canRenderQr ? (
              <QrCanvasErrorBoundary
                resetKey={`${text}:${size}:${fgColor}:${bgColor}`}
                fallbackMessage={t('qrGenerator.renderError')}
              >
                <div
                  ref={qrRef}
                  className="flex items-center justify-center overflow-hidden rounded-2xl border border-gray-200 p-4 dark:border-white/10"
                  style={{ backgroundColor: bgColor }}
                >
                  <QRCodeCanvas
                    value={text}
                    size={size}
                    style={{ width: '100%', maxWidth: 300, height: 'auto' }}
                    fgColor={fgColor}
                    bgColor={bgColor}
                    level={QR_DEFAULT_LEVEL}
                    marginSize={QR_MARGIN_SIZE}
                    role="img"
                    aria-label={t('qrGenerator.canvasAriaLabel')}
                  />
                </div>
              </QrCanvasErrorBoundary>
            ) : (
              <div className="flex min-h-60 w-full max-w-xs items-center justify-center rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-white/15 dark:text-gray-400">
                {!capacity.isWithinCapacity
                  ? capacityErrorLabel
                  : t('qrGenerator.emptyPreview')}
              </div>
            )}

            <Button
              onClick={downloadQR}
              disabled={!canRenderQr}
              className="h-12 w-full max-w-xs bg-pink-600 font-bold text-white hover:bg-pink-700"
            >
              <Download className="me-2 h-5 w-5" aria-hidden="true" />
              {t('qrGenerator.download')}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
