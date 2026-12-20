import { EncryptedPDFError, PDFDocument } from 'pdf-lib';

import { FILE_LIMITS, isValidFileSize } from '@/lib/fileLimits';

export type PdfMergeErrorCode =
  | 'too_few_files'
  | 'too_many_files'
  | 'file_too_large'
  | 'total_too_large'
  | 'encrypted'
  | 'corrupt';

export class PdfMergeError extends Error {
  readonly code: PdfMergeErrorCode;

  constructor(code: PdfMergeErrorCode, message: string) {
    super(message);
    this.name = 'PdfMergeError';
    this.code = code;
  }
}

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  if (files.length < FILE_LIMITS.pdf.minFiles) {
    throw new PdfMergeError('too_few_files', 'Select at least two PDF files.');
  }
  if (files.length > FILE_LIMITS.pdf.maxFiles) {
    throw new PdfMergeError(
      'too_many_files',
      `You can merge at most ${FILE_LIMITS.pdf.maxFiles} PDF files at once.`,
    );
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (
    files.some(
      (file) => !isValidFileSize(file.size, FILE_LIMITS.pdf.maxFileBytes),
    )
  ) {
    throw new PdfMergeError(
      'file_too_large',
      'Each PDF must be larger than zero and no larger than 50 MB.',
    );
  }
  if (totalBytes > FILE_LIMITS.pdf.maxTotalBytes) {
    throw new PdfMergeError(
      'total_too_large',
      'The combined size of selected PDFs must not exceed 100 MB.',
    );
  }

  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    try {
      const pdf = await PDFDocument.load(arrayBuffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => {
        mergedPdf.addPage(page);
      });
    } catch (error) {
      if (
        error instanceof EncryptedPDFError ||
        (error instanceof Error && /encrypted/i.test(error.message))
      ) {
        throw new PdfMergeError(
          'encrypted',
          `PDF "${file.name}" is password-protected.`,
        );
      }
      throw new PdfMergeError(
        'corrupt',
        `PDF "${file.name}" could not be parsed.`,
      );
    }
  }

  try {
    return await mergedPdf.save();
  } catch {
    throw new PdfMergeError('corrupt', 'Merged PDF could not be saved.');
  }
}
