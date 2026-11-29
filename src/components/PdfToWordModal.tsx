import React, { useState } from 'react';
import {
  FileText,
  FileCheck2,
  ScanText,
  Sparkles,
  X,
  Loader2,
  AlertCircle
} from 'lucide-react';
import type { PDFPageItem, LoadedFile } from '../types';
import { convertPdfToDocx, downloadDocx, type DocxConversionOptions, type ConversionProgress } from '../utils/pdfToWord';

interface PdfToWordModalProps {
  pages: PDFPageItem[];
  filesMap: Map<string, LoadedFile>;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const PdfToWordModal: React.FC<PdfToWordModalProps> = ({
  pages,
  filesMap,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [enableOcr, setEnableOcr] = useState<boolean>(true);
  const [extractImagesAsBackup, setExtractImagesAsBackup] = useState<boolean>(false);
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [progress, setProgress] = useState<ConversionProgress>({
    currentStep: 0,
    totalSteps: pages.length,
    percentage: 0,
    message: '',
  });
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const handleStartConversion = async () => {
    if (pages.length === 0) return;
    setIsConverting(true);
    setErrorMsg('');

    try {
      const options: DocxConversionOptions = {
        enableOcr,
        extractImagesAsVisualBackup: extractImagesAsBackup,
      };

      const docxBlob = await convertPdfToDocx(
        pages,
        filesMap,
        options,
        (p) => setProgress(p)
      );

      const firstFileName = pages[0]?.sourceFileName?.replace(/\.[^/.]+$/, '') || 'Document';
      const outputName = `${firstFileName}_Converted.docx`;

      downloadDocx(docxBlob, outputName);
      onSuccess?.();
      setTimeout(() => {
        onClose();
        setIsConverting(false);
      }, 1200);
    } catch (err: any) {
      console.error('PDF to Word conversion failed:', err);
      setErrorMsg(err?.message || 'Conversion failed. Please try again or check console.');
      setIsConverting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-100">
      <div className="bg-white dark:bg-black neo-border-3 neo-shadow-lg p-5 sm:p-7 w-full max-w-lg text-black dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b-2 border-black dark:border-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-blue-600 text-white neo-border flex items-center justify-center">
              <FileText className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-black text-base uppercase tracking-tight">Convert PDF to Word (.docx)</h3>
              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Converting {pages.length} page{pages.length !== 1 ? 's' : ''} to editable Word document
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isConverting}
            className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 disabled:opacity-30"
            aria-label="Close Convert Modal"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Info banner */}
        <div className="my-4 p-3 bg-blue-50 dark:bg-blue-950/80 neo-border text-xs font-bold text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-black uppercase text-[11px] text-blue-700 dark:text-blue-300">
              High-Fidelity Document Structure Retained
            </p>
            <p className="text-[11px] mt-0.5 text-slate-700 dark:text-slate-300">
              Extracts native text, font sizes, headings, and bold/italic styles while preserving page-by-page layout into standard Microsoft Word (.docx).
            </p>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3 mb-5">
          <p className="text-xs font-black uppercase tracking-wider text-black dark:text-white">
            Conversion Modes & Options:
          </p>

          {/* OCR Option */}
          <label
            className={`flex items-start gap-3 p-3 neo-border cursor-pointer transition-colors ${
              enableOcr
                ? 'bg-blue-100 dark:bg-blue-950/60 ring-2 ring-blue-600'
                : 'bg-white dark:bg-slate-900 hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={enableOcr}
              onChange={(e) => setEnableOcr(e.target.checked)}
              disabled={isConverting}
              className="mt-1 w-4 h-4 accent-blue-600 neo-border cursor-pointer"
            />
            <div className="flex-1">
              <div className="flex items-center gap-1.5 font-black text-xs uppercase">
                <ScanText className="w-4 h-4 text-blue-600 stroke-[2.5]" />
                <span>Enable Optical Character Recognition (OCR)</span>
                <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.2 neo-border ml-1">
                  RECOMMENDED
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1">
                Reads and extracts selectable text from scanned sheets, photos, and rasterized PDFs directly in your browser.
              </p>
            </div>
          </label>

          {/* No-OCR / Direct Extract Only notice */}
          {!enableOcr && (
            <div className="p-2.5 bg-amber-50 dark:bg-amber-950/60 neo-border text-xs font-bold text-amber-900 dark:text-amber-200">
              <strong>Standard Mode (No OCR):</strong> Fast direct vector-text extraction. Ideal for digital PDFs created in Word, Google Docs, or LaTeX.
            </div>
          )}

          {/* Visual Backup Image Option */}
          <label
            className={`flex items-start gap-3 p-3 neo-border cursor-pointer transition-colors ${
              extractImagesAsBackup
                ? 'bg-blue-100 dark:bg-blue-950/60 ring-2 ring-blue-600'
                : 'bg-white dark:bg-slate-900 hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={extractImagesAsBackup}
              onChange={(e) => setExtractImagesAsBackup(e.target.checked)}
              disabled={isConverting}
              className="mt-1 w-4 h-4 accent-blue-600 neo-border cursor-pointer"
            />
            <div className="flex-1">
              <span className="font-black text-xs uppercase">
                Embed Visual Page Snapshots as Reference
              </span>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                Includes high-resolution visual layout snapshots alongside the editable text in Word for exact 1:1 visual fidelity.
              </p>
            </div>
          </label>
        </div>

        {/* Progress Bar during conversion */}
        {isConverting && (
          <div className="mb-5 p-3.5 bg-slate-100 dark:bg-slate-900 neo-border space-y-2">
            <div className="flex items-center justify-between text-xs font-black uppercase">
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin stroke-[2.5]" />
                <span>{progress.message || 'Converting...'}</span>
              </span>
              <span>{progress.percentage}%</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-800 h-3 neo-border overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all duration-200"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="mb-4 p-2.5 bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200 neo-border flex items-center gap-2 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isConverting}
            className="px-4 py-2 neo-border neo-btn bg-white dark:bg-black text-xs font-black uppercase disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleStartConversion}
            disabled={isConverting || pages.length === 0}
            className="px-6 py-2.5 neo-border-3 neo-shadow bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 disabled:opacity-50"
          >
            {isConverting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin stroke-[2.5]" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <FileCheck2 className="w-4 h-4 stroke-[2.5]" />
                <span>Convert to Word (.docx)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
