import * as pdfjsLib from 'pdfjs-dist';
import {
  Document,
  Paragraph,
  TextRun,
  Packer,
  HeadingLevel,
  AlignmentType,
  ImageRun,
} from 'docx';
import type { PDFPageItem, LoadedFile } from '../types';

export interface DocxConversionOptions {
  enableOcr: boolean;
  ocrLanguage?: string;
  extractImagesAsVisualBackup?: boolean;
}

export interface ConversionProgress {
  currentStep: number;
  totalSteps: number;
  percentage: number;
  message: string;
}

interface ExtractedTextLine {
  y: number;
  x: number;
  items: {
    str: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    fontName: string;
    isBold: boolean;
    isItalic: boolean;
  }[];
}

/**
 * Extract structured text items with coordinates, typography & styling from a PDF page
 */
async function extractPageTextLayout(
  pdfData: Uint8Array,
  pageIndex: number
): Promise<{ lines: ExtractedTextLine[]; totalWords: number }> {
  const copy = pdfData.slice(0);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(pageIndex + 1);
  const textContent = await page.getTextContent();

  const rawItems: {
    str: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    fontName: string;
    isBold: boolean;
    isItalic: boolean;
  }[] = [];

  let wordCount = 0;

  for (const item of textContent.items) {
    if (!('str' in item)) continue;
    const str = item.str;
    if (!str || str.trim() === '') continue;

    wordCount += str.trim().split(/\s+/).length;

    // transform: [scaleX, skewY, skewX, scaleY, translateX, translateY]
    const transform = item.transform;
    const x = transform[4];
    const y = transform[5]; // PDF coordinate origin is bottom-left
    const fontSize = Math.sqrt((transform[0] * transform[0]) + (transform[1] * transform[1])) || 12;
    const fontName = item.fontName || '';
    const isBold = /bold|black|heavy|medium/i.test(fontName);
    const isItalic = /italic|oblique/i.test(fontName);

    rawItems.push({
      str,
      x,
      y,
      width: item.width || 0,
      height: item.height || fontSize,
      fontSize,
      fontName,
      isBold,
      isItalic,
    });
  }

  // Group text items into lines based on vertical proximity (tolerance ~4pt)
  // Note: PDF y starts at 0 at bottom, so higher y is higher on the page
  rawItems.sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: ExtractedTextLine[] = [];
  const lineTolerance = 4.5;

  for (const item of rawItems) {
    let matchedLine = lines.find((line) => Math.abs(line.y - item.y) <= lineTolerance);
    if (!matchedLine) {
      matchedLine = { y: item.y, x: item.x, items: [] };
      lines.push(matchedLine);
    }
    matchedLine.items.push(item);
  }

  // Sort lines from top of the page to bottom, and items left-to-right within each line
  lines.sort((a, b) => b.y - a.y);
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    if (line.items.length > 0) {
      line.x = line.items[0].x;
    }
  }

  return { lines, totalWords: wordCount };
}

/**
 * Perform Optical Character Recognition (OCR) on an image / scanned PDF page using Tesseract.js
 */
async function performOcrOnImage(
  dataUrl: string,
  onProgress?: (progressPercent: number) => void
): Promise<string[]> {
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');

    onProgress?.(25);
    const ret = await worker.recognize(dataUrl);
    onProgress?.(100);
    await worker.terminate();

    const text = ret.data.text || '';
    return text.split('\n').filter((line) => line.trim().length > 0);
  } catch (err) {
    console.warn('OCR processing error, continuing with fallback:', err);
    return [];
  }
}

/**
 * Convert base64 / dataUrl image to Uint8Array for docx ImageRun embedding
 */
async function dataUrlToUint8Array(dataUrl: string): Promise<Uint8Array> {
  const res = await fetch(dataUrl);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Convert selected or all pages to a formatted Microsoft Word (.docx) document
 */
export async function convertPdfToDocx(
  pages: PDFPageItem[],
  filesMap: Map<string, LoadedFile>,
  options: DocxConversionOptions,
  onProgress?: (progress: ConversionProgress) => void
): Promise<Blob> {
  const docChildren: Paragraph[] = [];
  const totalPages = pages.length;

  for (let i = 0; i < totalPages; i++) {
    const page = pages[i];
    const pageNum = i + 1;
    const progressBase = Math.round((i / totalPages) * 100);

    onProgress?.({
      currentStep: i + 1,
      totalSteps: totalPages,
      percentage: progressBase,
      message: `Analyzing page ${pageNum} of ${totalPages}...`,
    });

    const file = filesMap.get(page.sourceFileId);

    // Header label for multi-page documents (retaining source sheet reference)
    if (totalPages > 1) {
      docChildren.push(
        new Paragraph({
          text: `— Page ${pageNum} (${page.sourceFileName}) —`,
          alignment: AlignmentType.CENTER,
          spacing: { before: i > 0 ? 300 : 100, after: 150 },
          heading: HeadingLevel.HEADING_3,
        })
      );
    }

    let pageHasText = false;

    // 1. ATTEMPT NATIVE TEXT EXTRACTION IF PDF
    if (page.sourceType === 'pdf' && file?.pdfBytes) {
      try {
        const { lines, totalWords } = await extractPageTextLayout(file.pdfBytes, page.sourcePageIndex);

        if (totalWords > 5) {
          pageHasText = true;

          // Convert each extracted line into styled Word paragraphs
          for (const line of lines) {
            const runs: TextRun[] = [];

            // Detect potential heading style
            const avgFontSize = line.items.reduce((acc, it) => acc + it.fontSize, 0) / line.items.length;
            const isHeading = avgFontSize >= 15;

            for (let itemIdx = 0; itemIdx < line.items.length; itemIdx++) {
              const it = line.items[itemIdx];
              // Add space between text runs if needed
              const needsSpace =
                itemIdx > 0 &&
                !it.str.startsWith(' ') &&
                !line.items[itemIdx - 1].str.endsWith(' ');

              runs.push(
                new TextRun({
                  text: (needsSpace ? ' ' : '') + it.str,
                  bold: it.isBold,
                  italics: it.isItalic,
                  size: Math.round(it.fontSize * 2), // Word font size is in half-points (e.g. 12pt = 24)
                  font: 'Arial',
                })
              );
            }

            docChildren.push(
              new Paragraph({
                children: runs,
                spacing: { before: isHeading ? 140 : 40, after: isHeading ? 80 : 40 },
                alignment: AlignmentType.LEFT,
              })
            );
          }
        }
      } catch (err) {
        console.warn('Text layout extraction error for page', pageNum, err);
      }
    }

    // 2. OCR FOR SCANNED OR IMAGE PAGES (IF OCR ENABLED AND NO NATIVE TEXT FOUND)
    if (!pageHasText && options.enableOcr) {
      onProgress?.({
        currentStep: i + 1,
        totalSteps: totalPages,
        percentage: progressBase + Math.round(50 / totalPages),
        message: `Running OCR on page ${pageNum}... (extracting text from scan)`,
      });

      const ocrLines = await performOcrOnImage(page.thumbnailUrl);

      if (ocrLines.length > 0) {
        pageHasText = true;
        for (const lineText of ocrLines) {
          docChildren.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: lineText,
                  size: 24, // 12pt
                  font: 'Arial',
                }),
              ],
              spacing: { before: 40, after: 40 },
            })
          );
        }
      }
    }

    // 3. VISUAL PAGE RETENTION (HIGH FIDELITY FORMAT RETAINED)
    // If it's an image, scanned document with no text, or user requested full visual preservation:
    if (!pageHasText || options.extractImagesAsVisualBackup) {
      try {
        const imageBytes = await dataUrlToUint8Array(page.thumbnailUrl);

        // Calculate aspect-ratio fit inside standard Word page margin (approx 500pt width)
        const maxDocWidth = 520;
        const aspectRatio = page.height > 0 ? page.height / page.width : 1.414;
        const targetWidth = Math.min(page.width, maxDocWidth);
        const targetHeight = targetWidth * aspectRatio;

        docChildren.push(
          new Paragraph({
            children: [
              new ImageRun({
                data: imageBytes,
                transformation: {
                  width: Math.round(targetWidth),
                  height: Math.round(targetHeight),
                },
                type: 'jpg',
              }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 180 },
          })
        );
      } catch (imgErr) {
        console.warn('Could not embed page preview image into docx:', imgErr);
      }
    }

    // Page separator divider if not last page
    if (i < totalPages - 1) {
      docChildren.push(
        new Paragraph({
          text: '',
          pageBreakBefore: true,
        })
      );
    }
  }

  onProgress?.({
    currentStep: totalPages,
    totalSteps: totalPages,
    percentage: 95,
    message: 'Compiling Word (.docx) document...',
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 inch
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children: docChildren.length > 0 ? docChildren : [
          new Paragraph({
            text: 'PDFWonder - Converted Document',
            heading: HeadingLevel.HEADING_1,
          }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBlob(doc);

  onProgress?.({
    currentStep: totalPages,
    totalSteps: totalPages,
    percentage: 100,
    message: 'Conversion completed!',
  });

  return buffer;
}

/**
 * Trigger immediate browser download of the generated .docx file
 */
export function downloadDocx(blob: Blob, filename: string = 'PDFWonder_Converted.docx') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
