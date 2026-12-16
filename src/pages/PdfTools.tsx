import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  Layers,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { FileDropzone } from '@/components/FileDropzone';
import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { usePdfMerger } from '@/hooks/usePdfMerger';
import { FILE_LIMITS } from '@/lib/fileLimits';

export default function PdfTools() {
  const { t } = useTranslation();

  const {
    files,
    isProcessing,
    validationError,
    fileInputRef,
    handleFileChange,
    handleFilesDrop,
    removeFile,
    moveFile,
    mergeAndDownload,
  } = usePdfMerger();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <ToolHeader
        icon={<Layers className="h-8 w-8" />}
        iconClassName="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        title={t('pdfTools.title')}
        description={t('pdfTools.desc')}
      />

      <FileDropzone
        id="pdf-upload"
        inputRef={fileInputRef}
        accept="application/pdf"
        multiple
        title={t('pdfTools.dropzoneTitle')}
        limitsText={t('pdfTools.limits')}
        browseLabel={t('pdfTools.browse')}
        icon={<UploadCloud className="h-10 w-10 group-hover:text-blue-500" />}
        accentClassName="hover:border-blue-500 focus-within:border-blue-500 focus-within:ring-blue-500"
        onFileChange={handleFileChange}
        onFilesDrop={handleFilesDrop}
      />

      {validationError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-300"
        >
          {validationError}
        </p>
      )}

      {files.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <h2 className="border-b border-gray-200 pb-2 text-lg font-bold text-gray-900 dark:border-white/5 dark:text-white">
              {t('pdfTools.selectedFiles')} ({files.length})
            </h2>

            <ul className="max-h-96 space-y-3 overflow-y-auto p-1 pe-2">
              {files.map((file, index) => (
                <li
                  key={file.id}
                  className="group flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-white/5 dark:bg-white/5"
                >
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => moveFile(index, index - 1)}
                      disabled={index === 0}
                      className="rounded border border-gray-200 bg-white/80 p-1 text-gray-700 hover:bg-white hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:border-white/5 dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/20 dark:hover:text-blue-400 dark:focus-visible:ring-blue-400"
                      aria-label={`${t('pdfTools.moveUp')}: ${file.file.name}`}
                      title={t('pdfTools.moveUp')}
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFile(index, index + 1)}
                      disabled={index === files.length - 1}
                      className="rounded border border-gray-200 bg-white/80 p-1 text-gray-700 hover:bg-white hover:text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:border-white/5 dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/20 dark:hover:text-blue-400 dark:focus-visible:ring-blue-400"
                      aria-label={`${t('pdfTools.moveDown')}: ${file.file.name}`}
                      title={t('pdfTools.moveDown')}
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-rose-500/20 font-mono text-xs font-bold text-rose-700 dark:text-rose-400">
                    PDF
                  </div>

                  <div
                    className="min-w-0 flex-1 truncate font-mono text-sm leading-tight text-gray-700 dark:text-gray-300"
                    dir="ltr"
                  >
                    {file.file.name}
                  </div>

                  <div className="min-w-20 shrink-0 text-end text-xs font-semibold whitespace-nowrap text-gray-600 dark:text-gray-400">
                    {(file.file.size / 1024 / 1024).toFixed(2)}{' '}
                    {t('common.units.mb')}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(file.id)}
                    aria-label={`${t('pdfTools.removeFile')}: ${file.file.name}`}
                    className="shrink-0 rounded-lg p-2 text-gray-600 transition-colors hover:bg-red-500/10 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 focus-visible:outline-none dark:text-gray-400 dark:hover:text-red-400 dark:focus-visible:ring-red-400"
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            {files.length < FILE_LIMITS.pdf.minFiles && (
              <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm font-semibold text-amber-900 dark:text-amber-300">
                <AlertTriangle
                  className="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
                {t('pdfTools.minFiles')}
              </div>
            )}

            <Button
              onClick={mergeAndDownload}
              disabled={files.length < FILE_LIMITS.pdf.minFiles || isProcessing}
              size="lg"
              className="mt-6 w-full text-lg"
            >
              {isProcessing ? (
                <span className="animate-pulse">{t('pdfTools.merging')}</span>
              ) : (
                <>
                  <Download className="me-2 h-5 w-5" aria-hidden="true" />
                  {t('pdfTools.mergeBtn')}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
