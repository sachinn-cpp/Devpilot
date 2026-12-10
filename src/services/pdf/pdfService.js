import fs from 'node:fs';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { validatePdfFile } from '../../utils/validators.js';
import { FileError } from '../../utils/errors.js';

/**
 * Extract normalized text and metadata from a PDF buffer.
 */
export async function extractTextFromPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new FileError('Cannot parse an empty PDF buffer.');
  }

  let data;
  try {
    // Copy into an isolated Uint8Array (byteOffset 0) because pdf-parse's bundled pdf.js
    // can misread Node Buffers that share an underlying ArrayBuffer slab.
    const isolatedBytes = Uint8Array.from(buffer);
    data = await pdfParse(isolatedBytes);
  } catch (err) {
    throw new FileError(
      `Failed to parse PDF document. Ensure it is not encrypted or corrupted. (${err.message})`,
      err
    );
  }

  const rawText = (data?.text || '').replace(/\r\n/g, '\n');
  const normalizedText = rawText
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalizedText.length < 20) {
    throw new FileError(
      'No readable text could be extracted from this PDF. It may be a scanned/image-only PDF.'
    );
  }

  return {
    text: normalizedText,
    pageCount: data?.numpages || 1,
    info: data?.info || {}
  };
}

/**
 * Validate and extract text from a PDF file on disk.
 */
export async function extractTextFromPdf(filePath) {
  const { path: resolvedPath, sizeBytes } = validatePdfFile(filePath);
  const buffer = fs.readFileSync(resolvedPath);
  const parsed = await extractTextFromPdfBuffer(buffer);
  return {
    ...parsed,
    filePath: resolvedPath,
    sizeBytes
  };
}
