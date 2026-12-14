import { useState } from 'react';

import { useTranslation } from 'react-i18next';

import {
  extractFileExtension,
  isValidExtension,
  replaceFileExtension,
} from '@/lib/extension';
import { FILE_LIMITS, isValidFileSize } from '@/lib/fileLimits';
import { downloadBlob } from '@/services/downloadService';

import type { ChangeEvent } from 'react';

export function useExtensionTools() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newExtension, setNewExtension] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  const handleValidFile = (file: File) => {
    if (file.size <= 0) {
      setError(t('extensionTools.invalidFile'));
      return;
    }
    if (!isValidFileSize(file.size, FILE_LIMITS.extension.maxFileBytes)) {
      setError(t('extensionTools.fileTooLarge'));
      return;
    }
    setError(null);
    setSelectedFile(file);
    setNewExtension(extractFileExtension(file.name));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleValidFile(e.target.files[0]);
    }
    // Clearing the control allows choosing the same file again after an error or change.
    e.target.value = '';
  };

  const handleFilesDrop = (files: FileList) => {
    if (files.length > 0) {
      handleValidFile(files[0]);
    }
  };

  const modifyExtension = () => {
    if (!selectedFile || !newExtension) return;

    if (!isValidExtension(newExtension)) {
      setError(t('extensionTools.invalidExtension'));
      return;
    }
    if (
      !isValidFileSize(selectedFile.size, FILE_LIMITS.extension.maxFileBytes)
    ) {
      setError(t('extensionTools.fileTooLarge'));
      return;
    }

    try {
      setError(null);
      // Wrap the File directly instead of copying up to 100 MB into an ArrayBuffer.
      const blob = new Blob([selectedFile], {
        type: 'application/octet-stream',
      });
      const renamed = replaceFileExtension(selectedFile.name, newExtension);
      downloadBlob(blob, renamed);
    } catch {
      setError(t('extensionTools.error'));
    }
  };

  return {
    selectedFile,
    setSelectedFile,
    newExtension,
    setNewExtension,
    error,
    handleFileChange,
    handleFilesDrop,
    modifyExtension,
  };
}
