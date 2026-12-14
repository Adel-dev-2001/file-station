import { useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { FILE_LIMITS, isValidFileSize } from '@/lib/fileLimits';
import { createUniqueId } from '@/lib/id';
import { downloadBlob } from '@/services/downloadService';
import { mergePdfs, PdfMergeError } from '@/services/pdfService';

import type { UploadedPDF } from '@/types/pdf';
import type { ChangeEvent } from 'react';

export function usePdfMerger() {
  const [files, setFiles] = useState<UploadedPDF[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  const isValidPdf = (file: File) => {
    return (
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf')
    );
  };

  const addFiles = (selectedFiles: FileList | null) => {
    const warnings: string[] = [];
    const accepted: UploadedPDF[] = [];
    let totalBytes = files.reduce((sum, item) => sum + item.file.size, 0);

    for (const file of Array.from(selectedFiles || [])) {
      if (!isValidPdf(file)) {
        warnings.push(t('pdfTools.invalidType'));
        continue;
      }
      if (!isValidFileSize(file.size, FILE_LIMITS.pdf.maxFileBytes)) {
        warnings.push(t('pdfTools.fileTooLarge'));
        continue;
      }
      if (files.length + accepted.length >= FILE_LIMITS.pdf.maxFiles) {
        warnings.push(t('pdfTools.tooManyFiles'));
        break;
      }
      if (totalBytes + file.size > FILE_LIMITS.pdf.maxTotalBytes) {
        warnings.push(t('pdfTools.totalTooLarge'));
        continue;
      }

      accepted.push({
        id: createUniqueId(),
        file,
      });
      totalBytes += file.size;
    }

    if (accepted.length > 0) setFiles((prev) => [...prev, ...accepted]);
    setValidationError(
      warnings.length > 0 ? [...new Set(warnings)].join(' ') : null,
    );
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
  };

  const handleFilesDrop = (droppedFiles: FileList) => {
    addFiles(droppedFiles);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const moveFile = (from: number, to: number) => {
    setFiles((prev) => {
      if (
        from < 0 ||
        to < 0 ||
        from >= prev.length ||
        to >= prev.length ||
        from === to
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const mergeAndDownload = async () => {
    if (files.length < FILE_LIMITS.pdf.minFiles) return;
    setIsProcessing(true);
    setValidationError(null);
    try {
      const rawFiles = files.map((f) => f.file);
      const pdfBytes = await mergePdfs(rawFiles);
      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: 'application/pdf',
      });
      downloadBlob(blob, `merged_${Date.now()}.pdf`);
    } catch (error) {
      if (error instanceof PdfMergeError) {
        switch (error.code) {
          case 'encrypted':
            setValidationError(t('pdfTools.errorEncrypted'));
            break;
          case 'corrupt':
            setValidationError(t('pdfTools.errorCorrupt'));
            break;
          case 'file_too_large':
            setValidationError(t('pdfTools.fileTooLarge'));
            break;
          case 'total_too_large':
            setValidationError(t('pdfTools.totalTooLarge'));
            break;
          case 'too_many_files':
            setValidationError(t('pdfTools.tooManyFiles'));
            break;
          case 'too_few_files':
            setValidationError(t('pdfTools.minFiles'));
            break;
        }
      } else {
        setValidationError(t('pdfTools.error'));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    files,
    isProcessing,
    validationError,
    fileInputRef,
    handleFileChange,
    handleFilesDrop,
    removeFile,
    moveFile,
    mergeAndDownload,
  };
}
