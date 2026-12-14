import { useState } from 'react';

import { cn } from '@/lib/utils';

import type { ChangeEvent, DragEvent, ReactNode, RefObject } from 'react';

export interface FileDropzoneProps {
  id: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  accept?: string;
  multiple?: boolean;
  title: string;
  subtitle?: string;
  limitsText?: string;
  browseLabel: string;
  icon: ReactNode;
  accentClassName?: string;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onFilesDrop: (files: FileList) => void;
}

export function FileDropzone({
  id,
  inputRef,
  accept,
  multiple = false,
  title,
  subtitle,
  limitsText,
  browseLabel,
  icon,
  accentClassName = 'hover:border-primary-500 focus-within:border-primary-500 focus-within:ring-primary-500',
  onFileChange,
  onFilesDrop,
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const titleId = `${id}-title`;
  const subtitleId = subtitle ? `${id}-subtitle` : undefined;
  const limitsId = limitsText ? `${id}-limits` : undefined;
  const describedBy =
    [titleId, subtitleId, limitsId].filter(Boolean).join(' ') || undefined;

  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
      onFilesDrop(e.dataTransfer.files);
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'group relative flex min-h-60 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-300 bg-white px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-gray-50 dark:border-gray-700 dark:bg-surface dark:focus-within:ring-offset-page',
        accentClassName,
        isDragging &&
          'border-primary-500 bg-primary-500/5 dark:bg-primary-500/10',
      )}
    >
      <div className="flex flex-col items-center justify-center">
        <div
          className="mb-3 text-gray-600 transition-colors dark:text-gray-400"
          aria-hidden="true"
        >
          {icon}
        </div>
        <p
          id={titleId}
          className="mb-2 text-lg font-semibold text-gray-800 dark:text-gray-200"
        >
          {title}
        </p>
        {subtitle && (
          <p
            id={subtitleId}
            className="mb-2 text-sm text-gray-600 dark:text-gray-400"
          >
            {subtitle}
          </p>
        )}
        {limitsText && (
          <p
            id={limitsId}
            className="mb-4 text-xs text-gray-600 dark:text-gray-400"
          >
            {limitsText}
          </p>
        )}
        {/* Stretched pseudo-element lets users click anywhere in the dropzone without nesting block elements inside <label>. */}
        <label
          htmlFor={id}
          className="mt-2 inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-transparent px-8 py-2.5 text-sm font-medium text-gray-900 transition-colors after:absolute after:inset-0 after:content-[''] hover:bg-gray-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
        >
          <span>{browseLabel}</span>
        </label>
      </div>
      <input
        id={id}
        ref={inputRef}
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        aria-describedby={describedBy}
        onChange={onFileChange}
      />
    </div>
  );
}
