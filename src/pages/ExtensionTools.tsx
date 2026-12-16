import { File as FileIcon, FileCog, Info, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { FileDropzone } from '@/components/FileDropzone';
import { ToolHeader } from '@/components/ToolHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useExtensionTools } from '@/hooks/useExtensionTools';
import { FILE_LIMITS } from '@/lib/fileLimits';

export default function ExtensionTools() {
  const { t } = useTranslation();

  const {
    selectedFile,
    setSelectedFile,
    newExtension,
    setNewExtension,
    error,
    handleFileChange,
    handleFilesDrop,
    modifyExtension,
  } = useExtensionTools();

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <ToolHeader
        icon={<FileCog className="h-8 w-8" />}
        iconClassName="bg-orange-500/10 text-orange-600 dark:text-orange-400"
        title={t('extensionTools.title')}
        description={t('extensionTools.desc')}
      />

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-blue-900 dark:border-blue-500/20 dark:text-blue-200">
        <Info
          className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400"
          aria-hidden="true"
        />
        <div className="text-sm leading-relaxed">
          <strong className="text-blue-950 dark:text-blue-300">
            {t('extensionTools.noteTitle')}
          </strong>{' '}
          {t('extensionTools.noteDesc')}
        </div>
      </div>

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
          id="ext-upload"
          title={t('extensionTools.dropzoneTitle')}
          limitsText={t('extensionTools.limits')}
          browseLabel={t('extensionTools.browse')}
          icon={<FileIcon className="h-12 w-12 group-hover:text-orange-500" />}
          accentClassName="hover:border-orange-500 focus-within:border-orange-500 focus-within:ring-orange-500"
          onFileChange={handleFileChange}
          onFilesDrop={handleFilesDrop}
        />
      ) : (
        <Card>
          <CardContent className="space-y-6 pt-6">
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-gray-200 bg-gray-100 p-6 sm:flex-nowrap dark:border-white/5 dark:bg-white/5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <FileCog className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                <div
                  className="truncate font-mono text-lg font-semibold text-gray-800 dark:text-gray-200"
                  dir="ltr"
                >
                  {selectedFile.name}
                </div>
                <div className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {(selectedFile.size / 1024).toFixed(1)} {t('common.units.kb')}
                </div>
              </div>
              <Button
                onClick={() => setSelectedFile(null)}
                variant="ghost"
                className="text-gray-600 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
              >
                {t('extensionTools.changeFile')}
              </Button>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="new-extension-input"
                className="block text-sm font-semibold text-gray-700 dark:text-gray-300"
              >
                {t('extensionTools.newExtension')}
              </label>
              <div
                dir="ltr"
                className="flex overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500 dark:border-white/10 dark:bg-surface"
              >
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center border-e border-gray-200 bg-gray-50 px-4 font-mono font-bold text-gray-600 dark:border-white/10 dark:bg-surface-raised dark:text-gray-400"
                >
                  .
                </div>
                <input
                  id="new-extension-input"
                  type="text"
                  value={newExtension}
                  onChange={(e) =>
                    setNewExtension(
                      e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''),
                    )
                  }
                  placeholder={t('extensionTools.example')}
                  maxLength={FILE_LIMITS.extension.maxLength}
                  autoComplete="off"
                  spellCheck={false}
                  autoCapitalize="none"
                  className="flex-1 bg-transparent px-4 py-3 font-mono text-lg text-gray-900 outline-none dark:text-white"
                  dir="ltr"
                />
              </div>
            </div>

            <Button
              onClick={modifyExtension}
              disabled={!newExtension}
              className="h-14 w-full border-0 bg-orange-700 text-base font-bold text-white shadow-sm hover:bg-orange-800"
            >
              <Save className="me-2 h-5 w-5" aria-hidden="true" />
              {t('extensionTools.saveBtn')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
