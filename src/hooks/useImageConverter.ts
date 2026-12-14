import { useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { extractFileExtension, getConvertedBaseName } from '@/lib/extension';
import { FILE_LIMITS } from '@/lib/fileLimits';
import { downloadBlob } from '@/services/downloadService';
import {
  convertImage,
  supportsCanvasFormat,
  UnsupportedOutputFormatError,
} from '@/services/imageService';

import type { OutputFormat, UploadedFile } from '@/types/image';
import type { ChangeEvent } from 'react';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
]);

export function useImageConverter() {
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/png');
  const [quality, setQuality] = useState(90);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const webpSupported = useMemo(() => supportsCanvasFormat('image/webp'), []);

  useEffect(() => {
    const previewUrl = selectedFile?.previewUrl;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [selectedFile?.previewUrl]);

  const handleValidFile = (file: File) => {
    const extension = extractFileExtension(file.name).toLowerCase();
    const supportedByExtension = ALLOWED_IMAGE_EXTENSIONS.has(extension);
    const supportedByType = ALLOWED_IMAGE_TYPES.has(file.type);

    if (
      file.size <= 0 ||
      (!supportedByType && !(file.type === '' && supportedByExtension))
    ) {
      setError(t('imageConverter.invalidFile'));
      return;
    }
    if (file.size > FILE_LIMITS.image.maxFileBytes) {
      setError(t('imageConverter.tooLarge'));
      return;
    }

    setError(null);
    const previewUrl = URL.createObjectURL(file);
    setSelectedFile({ file, previewUrl });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleValidFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  const handleFilesDrop = (files: FileList) => {
    if (files.length > 0) {
      handleValidFile(files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const convert = async () => {
    if (!selectedFile) return;
    setIsConverting(true);
    setError(null);
    try {
      const blob = await convertImage(
        selectedFile.previewUrl,
        outputFormat,
        quality,
      );
      const baseName = getConvertedBaseName(selectedFile.file.name, 'image');
      const ext =
        outputFormat === 'image/jpeg'
          ? 'jpg'
          : outputFormat === 'image/png'
            ? 'png'
            : 'webp';
      downloadBlob(blob, `${baseName}_converted.${ext}`);
    } catch (err) {
      if (err instanceof UnsupportedOutputFormatError) {
        setError(t('imageConverter.webpUnsupported'));
      } else {
        setError(t('imageConverter.canvasError'));
      }
    } finally {
      setIsConverting(false);
    }
  };

  return {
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
  };
}
