import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { mergePdfs, PdfMergeError } from '@/services/pdfService';

async function createSamplePdfFile(
  name: string,
  pageCount: number,
): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) {
    doc.addPage([200, 200]);
  }
  const bytes = await doc.save();
  return new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
}

describe('pdfService', () => {
  it('merges multiple PDFs and preserves total page count', async () => {
    const first = await createSamplePdfFile('first.pdf', 1);
    const second = await createSamplePdfFile('second.pdf', 2);

    const mergedBytes = await mergePdfs([first, second]);
    const mergedDoc = await PDFDocument.load(mergedBytes);

    expect(mergedDoc.getPageCount()).toBe(3);
  });

  it('rejects fewer than two files with a typed error', async () => {
    const single = await createSamplePdfFile('only.pdf', 1);

    await expect(mergePdfs([single])).rejects.toMatchObject({
      name: 'PdfMergeError',
      code: 'too_few_files',
    });
  });

  it('rejects corrupt PDF bytes with code "corrupt"', async () => {
    const valid = await createSamplePdfFile('valid.pdf', 1);
    const corrupt = new File(
      [new Uint8Array([0x00, 0x01, 0x02, 0x03])],
      'broken.pdf',
      {
        type: 'application/pdf',
      },
    );

    await expect(mergePdfs([valid, corrupt])).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof PdfMergeError && error.code === 'corrupt',
    );
  });

  it('rejects encrypted PDFs with code "encrypted"', async () => {
    const valid = await createSamplePdfFile('valid.pdf', 1);
    const doc = await PDFDocument.create();
    doc.addPage([100, 100]);
    const plainBytes = await doc.save({ useObjectStreams: false });
    const plainText = new TextDecoder('latin1').decode(plainBytes);
    // Inject a minimal /Encrypt trailer reference so pdf-lib flags the document as encrypted.
    const encryptedText = plainText.replace(
      /trailer\s*<</,
      'trailer\n<<\n/Encrypt << /Filter /Standard /V 1 /R 2 /O (01234567890123456789012345678901) /U (01234567890123456789012345678901) /P -4 >>\n',
    );
    const encryptedFile = new File(
      [new TextEncoder().encode(encryptedText)],
      'locked.pdf',
      {
        type: 'application/pdf',
      },
    );

    await expect(mergePdfs([valid, encryptedFile])).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof PdfMergeError && error.code === 'encrypted',
    );
  });
});
