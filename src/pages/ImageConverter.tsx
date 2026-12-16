import {
  AlertCircle,
  Download,
  Image as ImageIcon,
  Settings,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { FileDropzone } from '@/components/FileDropzone';
import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { useImageConverter } from '@/hooks/useImageConverter';
import { cn } from '@/lib/utils';

import type { OutputFormat } from '@/types/image';

const OUTPUT_FORMATS: readonly OutputFormat[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
];

export default function ImageConverter() {
  const { t } = useTranslation();

  const {
    selectedFile,
    outputFormat,
    setOutputFormat,
    webpSupported,
    quality,
    setQuality,
    isConverting,
    error,
    fileInputRef,
    handleFileChange,
    handleFilesDrop,
    removeFile,
    convert,
  } = useImageConverter();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <ToolHeader
        icon={<ImageIcon className="h-8 w-8" />}
        iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        title={t('imageConverter.title')}
        description={t('imageConverter.desc')}
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-300"
        >
          {error}
        </p>
      )}

      {!selectedFile ? (
        <FileDropzone
          id="image-upload"
          inputRef={fileInputRef}
          accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
          title={t('imageConverter.dropzoneTitle')}
          subtitle={t('imageConverter.dropzoneSub')}
          limitsText={t('imageConverter.limits')}
          browseLabel={t('imageConverter.browse')}
          icon={
            <UploadCloud className="h-12 w-12 group-hover:text-emerald-500" />
          }
          accentClassName="hover:border-emerald-500 focus-within:border-emerald-500 focus-within:ring-emerald-500"
          onFileChange={handleFileChange}
          onFilesDrop={handleFilesDrop}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
          <Card>
            <CardContent className="flex flex-col items-center pt-6">
              <div className="relative mb-4 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-surface-raised">
                <img
                  src={selectedFile.previewUrl}
                  alt={t('imageConverter.previewAlt')}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="flex w-full items-center justify-between gap-4 rounded-lg border border-gray-200 bg-gray-100 p-4 dark:border-white/5 dark:bg-white/5">
                <div
                  className="min-w-0 flex-1 truncate font-mono text-sm text-gray-700 dark:text-gray-300"
                  dir="ltr"
                >
                  {selectedFile.file.name}
                </div>
                <div className="shrink-0 text-sm font-semibold whitespace-nowrap text-gray-600 dark:text-gray-400">
                  {(selectedFile.file.size / 1024).toFixed(1)}{' '}
                  {t('common.units.kb')}
                </div>
              </div>
              <Button
                onClick={removeFile}
                variant="danger"
                className="mt-4 w-full"
              >
                <Trash2 className="me-2 h-4 w-4" aria-hidden="true" />
                {t('imageConverter.remove')}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-6 pt-6">
              <div>
                <h2 className="mb-4 flex items-center text-lg font-bold text-gray-900 dark:text-white">
                  <Settings
                    className="me-2 h-5 w-5 text-gray-600 dark:text-gray-400"
                    aria-hidden="true"
                  />
                  {t('imageConverter.settings')}
                </h2>

                <fieldset className="mb-6">
                  <legend className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {t('imageConverter.outputFormat')}
                  </legend>
                  <div className="grid grid-cols-3 gap-3">
                    {OUTPUT_FORMATS.map((format) => {
                      const label = format.split('/')[1].toUpperCase();
                      const isSelected = outputFormat === format;
                      const isDisabled =
                        format === 'image/webp' && !webpSupported;
                      return (
                        <label
                          key={format}
                          className={cn(
                            'rounded-lg border px-2 py-3 text-center font-bold transition-all focus-within:ring-2 focus-within:ring-emerald-600 focus-within:ring-offset-2 focus-within:ring-offset-white dark:focus-within:ring-emerald-400 dark:focus-within:ring-offset-surface',
                            isDisabled
                              ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 opacity-60 dark:border-white/5 dark:bg-white/5 dark:text-gray-500'
                              : isSelected
                                ? 'cursor-pointer border-emerald-600 bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500 dark:border-emerald-500 dark:text-emerald-400'
                                : 'cursor-pointer border-gray-200 bg-transparent text-gray-700 hover:bg-gray-100 dark:border-white/10 dark:text-gray-400 dark:hover:bg-white/5',
                          )}
                        >
                          <input
                            type="radio"
                            name="output-format"
                            value={format}
                            checked={isSelected}
                            disabled={isDisabled}
                            onChange={() => setOutputFormat(format)}
                            className="sr-only"
                          />
                          <span>{label}</span>
                        </label>
                      );
                    })}
                  </div>
                  {!webpSupported && (
                    <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                      {t('imageConverter.webpUnsupported')}
                    </p>
                  )}
                </fieldset>

                {outputFormat !== 'image/png' && (
                  <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-white/5 dark:bg-white/5">
                    <div className="flex justify-between">
                      <label
                        htmlFor="image-quality"
                        className="text-sm font-semibold text-gray-700 dark:text-gray-300"
                      >
                        {t('imageConverter.quality')}
                      </label>
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {quality}%
                      </span>
                    </div>
                    <RangeSlider
                      id="image-quality"
                      min={10}
                      max={100}
                      step={5}
                      value={quality}
                      onChange={setQuality}
                      accent="emerald"
                    />
                    <p className="flex items-center text-xs text-gray-600 dark:text-gray-400">
                      <AlertCircle
                        className="me-1 h-3 w-3 shrink-0"
                        aria-hidden="true"
                      />
                      {t('imageConverter.qualityInfo')}
                    </p>
                  </div>
                )}
              </div>

              <hr className="border-gray-200 dark:border-white/5" />

              <Button
                onClick={convert}
                disabled={isConverting}
                size="lg"
                className="w-full border-0 bg-emerald-700 text-white hover:bg-emerald-800"
              >
                {isConverting ? (
                  <span className="animate-pulse">
                    {t('imageConverter.converting')}
                  </span>
                ) : (
                  <>
                    <Download className="me-2 h-5 w-5" aria-hidden="true" />
                    {t('imageConverter.convertBtn')}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
