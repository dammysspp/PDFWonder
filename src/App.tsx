import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  FileText,
  Sparkles,
  Layers,
  ShieldCheck,
  Zap,
  Info,
  Loader2,
  Sun,
  Moon,
  AlertCircle,
  X
} from 'lucide-react';

import type { PDFPageItem, LoadedFile, PageAnnotation, PageScaleMode } from './types';
import { renderPdfPageToDataUrl, getPdfPageCount, renderImageFileToDataUrl } from './utils/pdfRenderer';
import { generateExportPdf, downloadPdf } from './utils/pdfExporter';
import { FileDropzone } from './components/FileDropzone';
import { PageCard } from './components/PageCard';
import { PageListItem } from './components/PageListItem';
import { Toolbar } from './components/Toolbar';
import { PageEditorModal } from './components/PageEditorModal';
import { MoveToModal } from './components/MoveToModal';
import { PdfToWordModal } from './components/PdfToWordModal';

export function App() {
  const [pages, setPages] = useState<PDFPageItem[]>([]);
  const [filesMap, setFilesMap] = useState<Map<string, LoadedFile>>(new Map());
  const [selectedPageIndices, setSelectedPageIndices] = useState<Set<number>>(new Set());
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isPdfToWordOpen, setIsPdfToWordOpen] = useState(false);

  // Default mode is LIGHT mode
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return 'light';
    }
    return 'light';
  });

  // View Mode: 'grid' (cards) vs 'list' (compact row list with quick-jump controls)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Move To Modal state (for jumping a page e.g. from page 96 to 22 without scrolling!)
  const [movingPageIndex, setMovingPageIndex] = useState<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Drag & drop rearranging state
  const [draggedPageIndex, setDraggedPageIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Page Editor Modal state
  const [editingPage, setEditingPage] = useState<PDFPageItem | null>(null);

  // Export progress and settings
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({ percent: 0, text: '' });
  const [scaleMode, setScaleMode] = useState<PageScaleMode>('fit_a4');

  // Handle incoming PDF or image files with proper validation & error messages
  const handleFilesAdded = async (files: File[]) => {
    setIsLoadingFiles(true);
    setErrorMessage('');
    const newPages: PDFPageItem[] = [];
    const newFilesMap = new Map(filesMap);
    const unhandledFiles: string[] = [];

    for (let fIdx = 0; fIdx < files.length; fIdx++) {
      const file = files[fIdx];
      const fileId = 'file_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);

      if (!isPdf && !isImage) {
        unhandledFiles.push(file.name);
        continue;
      }

      setLoadingStatus(`Reading ${file.name} (${fIdx + 1}/${files.length})...`);

      try {
        if (isPdf) {
          const arrayBuffer = await file.arrayBuffer();
          const pdfBytes = new Uint8Array(arrayBuffer);
          const pageCount = await getPdfPageCount(pdfBytes);

          newFilesMap.set(fileId, {
            id: fileId,
            name: file.name,
            size: file.size,
            type: file.type || 'application/pdf',
            pageCount,
            pdfBytes,
          });

          for (let p = 0; p < pageCount; p++) {
            setLoadingStatus(`Rendering page ${p + 1} of ${pageCount} for ${file.name}...`);
            const { dataUrl, width, height } = await renderPdfPageToDataUrl(pdfBytes, p, 1.2);

            newPages.push({
              id: `page_${fileId}_${p}_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
              sourceFileId: fileId,
              sourceFileName: file.name,
              sourceType: 'pdf',
              sourcePageIndex: p,
              rotation: 0,
              thumbnailUrl: dataUrl,
              width,
              height,
              annotations: [],
            });
          }
        } else if (isImage) {
          setLoadingStatus(`Processing image ${file.name}...`);
          const { dataUrl, width, height } = await renderImageFileToDataUrl(file);

          newFilesMap.set(fileId, {
            id: fileId,
            name: file.name,
            size: file.size,
            type: file.type || 'image/jpeg',
            pageCount: 1,
            imageBlob: file,
          });

          newPages.push({
            id: `page_${fileId}_0_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
            sourceFileId: fileId,
            sourceFileName: file.name,
            sourceType: 'image',
            sourcePageIndex: 0,
            rotation: 0,
            thumbnailUrl: dataUrl,
            width,
            height,
            annotations: [],
          });
        }
      } catch (err) {
        console.error('Error processing file:', file.name, err);
        unhandledFiles.push(file.name);
      }
    }

    if (unhandledFiles.length > 0) {
      setErrorMessage(
        `Could not import ${unhandledFiles.length} file(s): ${unhandledFiles.join(', ')}. Please upload valid PDF documents or PNG/JPG/WebP images.`
      );
    }

    setFilesMap(newFilesMap);
    setPages((prev) => [...prev, ...newPages]);
    setIsLoadingFiles(false);
    setLoadingStatus('');
  };

  const handleSelectPage = (index: number, e: React.MouseEvent) => {
    setSelectedPageIndices((prev) => {
      const next = new Set(prev);
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        if (next.has(index)) {
          next.delete(index);
        } else {
          next.add(index);
        }
      } else {
        if (next.has(index) && next.size === 1) {
          next.clear();
        } else {
          next.clear();
          next.add(index);
        }
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedPageIndices.size === pages.length) {
      setSelectedPageIndices(new Set());
    } else {
      setSelectedPageIndices(new Set(pages.map((_, i) => i)));
    }
  };

  const handleRotatePage = (id: string, delta: number) => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const newRot = (p.rotation + delta + 360) % 360;
          return { ...p, rotation: newRot };
        }
        return p;
      })
    );
  };

  const handleRotateSelected = (delta: number) => {
    setPages((prev) =>
      prev.map((p, idx) => {
        if (selectedPageIndices.has(idx)) {
          const newRot = (p.rotation + delta + 360) % 360;
          return { ...p, rotation: newRot };
        }
        return p;
      })
    );
  };

  const handleRotateAll = (delta: number) => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        rotation: (p.rotation + delta + 360) % 360,
      }))
    );
  };

  const handleDeletePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
    setSelectedPageIndices(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedPageIndices.size === 0) return;
    setPages((prev) => prev.filter((_, idx) => !selectedPageIndices.has(idx)));
    setSelectedPageIndices(new Set());
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to remove all pages and start over?')) {
      setPages([]);
      setSelectedPageIndices(new Set());
    }
  };

  const handleDuplicatePage = (id: string) => {
    const pageIndex = pages.findIndex((p) => p.id === id);
    if (pageIndex === -1) return;

    const source = pages[pageIndex];
    const duplicated: PDFPageItem = {
      ...source,
      id: `page_${source.sourceFileId}_dup_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      annotations: source.annotations.map((a) => ({ ...a })),
    };

    const nextPages = [...pages];
    nextPages.splice(pageIndex + 1, 0, duplicated);
    setPages(nextPages);
  };

  const handleReverseOrder = () => {
    setPages((prev) => [...prev].reverse());
    setSelectedPageIndices(new Set());
  };

  // Reorder a page to an exact target position (e.g. from position 96 to position 22)
  const handleMovePageToIndex = (fromIndex: number, targetIndex: number) => {
    if (fromIndex === targetIndex || fromIndex < 0 || targetIndex < 0 || targetIndex >= pages.length) {
      return;
    }

    setPages((prev) => {
      const updated = [...prev];
      const [movedPage] = updated.splice(fromIndex, 1);
      updated.splice(targetIndex, 0, movedPage);
      return updated;
    });

    // Keep selection updated on the moved page
    setSelectedPageIndices(new Set([targetIndex]));
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedPageIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedPageIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedPageIndex === null || draggedPageIndex === targetIndex) {
      setDraggedPageIndex(null);
      setDragOverIndex(null);
      return;
    }

    handleMovePageToIndex(draggedPageIndex, targetIndex);
    setDraggedPageIndex(null);
    setDragOverIndex(null);
  };

  const handleSavePageEdits = (
    annotations: PageAnnotation[],
    rotation: number,
    newThumbnailUrl?: string,
    newDimensions?: { width: number; height: number }
  ) => {
    if (!editingPage) return;

    setPages((prev) =>
      prev.map((p) => {
        if (p.id === editingPage.id) {
          return {
            ...p,
            annotations,
            rotation,
            thumbnailUrl: newThumbnailUrl || p.thumbnailUrl,
            width: newDimensions ? newDimensions.width : p.width,
            height: newDimensions ? newDimensions.height : p.height,
            isEdited: annotations.length > 0 || !!newThumbnailUrl,
          };
        }
        return p;
      })
    );
  };

  const handleExport = async () => {
    if (pages.length === 0) return;
    setIsExporting(true);
    setExportProgress({ percent: 10, text: 'Preparing pages...' });

    try {
      const mergedPdfBytes = await generateExportPdf(
        pages,
        filesMap,
        scaleMode,
        (percent, text) => {
          setExportProgress({ percent, text });
        }
      );

      downloadPdf(mergedPdfBytes, `PDFWonder_${Date.now()}.pdf`);

      try {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#2563eb', '#0284c7', '#000000', '#ffffff'],
        });
      } catch {
        // Confetti fallback
      }
    } catch (err) {
      console.error('Failed to export PDF:', err);
      alert('Error creating exported PDF. Check console for details.');
    } finally {
      setIsExporting(false);
      setExportProgress({ percent: 0, text: '' });
    }
  };

  const editingPageIndex = editingPage ? pages.findIndex((p) => p.id === editingPage.id) : -1;

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#080c14] text-black dark:text-white flex flex-col font-sans transition-colors duration-150 overflow-x-hidden">
      {/* Top Banner / Announcement */}
      <div className="bg-black text-white dark:bg-blue-600 dark:text-white py-1 px-3 text-center text-[10px] sm:text-[11px] font-black tracking-widest uppercase border-b-2 border-black dark:border-white">
        PDFWONDER • BY SAMSCO COMMUNICATIONS • 100% PRIVATE CLIENT-SIDE
      </div>

      {/* Main Header */}
      <header className="border-b-3 border-black dark:border-white bg-white dark:bg-black sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 bg-blue-600 text-white neo-border-3 neo-shadow flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-lg sm:text-2xl font-black tracking-tight text-black dark:text-white uppercase truncate">
                  PDFWonder
                </h1>
                <span className="text-[9px] sm:text-[10px] font-black uppercase px-1.5 sm:px-2 py-0.5 bg-blue-600 text-white neo-border shrink-0">
                  PRO
                </span>
              </div>
              <p className="text-[10px] sm:text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider truncate">
                By Samsco Communications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 neo-border-3 neo-btn bg-white dark:bg-slate-900 text-black dark:text-white font-black"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-blue-400 stroke-[2.5]" />
              ) : (
                <Moon className="w-4 h-4 text-black stroke-[2.5]" />
              )}
            </button>

            <div className="hidden lg:flex items-center gap-1.5 text-xs font-black uppercase bg-blue-100 dark:bg-blue-950 px-3 py-1.5 neo-border">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
              <span>Private & Client-Side</span>
            </div>

            {pages.length > 0 && (
              <FileDropzone onFilesAdded={handleFilesAdded} isLoading={isLoadingFiles} compact />
            )}
          </div>
        </div>
      </header>

      {/* Error alert toast if invalid files uploaded */}
      {errorMessage && (
        <div className="bg-red-500 text-white neo-border-3 border-t-0 p-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 stroke-[2.5]" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage('')}
            className="p-1 hover:bg-red-600 neo-border bg-white text-black shrink-0"
            aria-label="Dismiss error notification"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {pages.length === 0 ? (
          /* Empty State / Neobrutalist Hero Section */
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 md:py-16 max-w-5xl mx-auto w-full">
            <div className="text-center space-y-3 sm:space-y-4 mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 neo-border bg-white dark:bg-black text-xs font-black uppercase neo-shadow-sm">
                <Sparkles className="w-4 h-4 text-blue-600 fill-current" />
                <span>PDFWonder (By Samsco Communications)</span>
              </div>
              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-black dark:text-white max-w-3xl leading-[1.1] uppercase mx-auto">
                The Ultimate <span className="text-blue-600 underline decoration-4 underline-offset-6 whitespace-nowrap">Client-Side</span> PDF Studio
              </h2>
              <p className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Merge PDFs with images, rearrange pages seamlessly, rotate, crop, draw, and auto-scale before exporting—zero server uploads.
              </p>
            </div>

            {/* Dropzone Card */}
            <FileDropzone onFilesAdded={handleFilesAdded} isLoading={isLoadingFiles} />

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mt-12 sm:mt-16 w-full">
              <div className="p-5 sm:p-6 bg-white dark:bg-black neo-border-3 neo-shadow flex flex-col gap-2.5">
                <div className="w-10 h-10 neo-border bg-blue-600 text-white flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5 stroke-[2.5]" />
                </div>
                <h3 className="font-black text-black dark:text-white text-base uppercase">Merge PDFs & Images</h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                  Mix multiple PDF documents with JPG, PNG, and WebP images into one unified document.
                </p>
              </div>

              <div className="p-5 sm:p-6 bg-white dark:bg-black neo-border-3 neo-shadow flex flex-col gap-2.5">
                <div className="w-10 h-10 neo-border bg-white dark:bg-slate-900 text-blue-600 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5 stroke-[2.5]" />
                </div>
                <h3 className="font-black text-black dark:text-white text-base uppercase">PDF to Word (.docx)</h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                  Export to editable Word with options for <strong>OCR</strong> (scanned text) or <strong>Direct Extraction</strong>.
                </p>
              </div>

              <div className="p-5 sm:p-6 bg-white dark:bg-black neo-border-3 neo-shadow flex flex-col gap-2.5">
                <div className="w-10 h-10 neo-border bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold">
                  <Zap className="w-5 h-5 stroke-[2.5]" />
                </div>
                <h3 className="font-black text-black dark:text-white text-base uppercase">Grid & List Views</h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                  Switch views and use 1-click <strong>"Move To"</strong> to jump page 96 to page 22 without 100-page scrolling.
                </p>
              </div>

              <div className="p-5 sm:p-6 bg-white dark:bg-black neo-border-3 neo-shadow flex flex-col gap-2.5">
                <div className="w-10 h-10 neo-border bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5 stroke-[2.5]" />
                </div>
                <h3 className="font-black text-black dark:text-white text-base uppercase">Crop, Draw & Annotate</h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                  Crop image sections, highlight key text, sketch freehand notes, or stamp text blocks directly.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Active Workspace: Toolbar + Page View (Grid or List) */
          <div className="flex-1 flex flex-col">
            <Toolbar
              totalPages={pages.length}
              selectedCount={selectedPageIndices.size}
              allSelected={selectedPageIndices.size === pages.length && pages.length > 0}
              scaleMode={scaleMode}
              onScaleModeChange={setScaleMode}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              isExporting={isExporting}
              exportProgress={exportProgress}
              onSelectAll={handleSelectAll}
              onRotateSelected={handleRotateSelected}
              onRotateAll={handleRotateAll}
              onDeleteSelected={handleDeleteSelected}
              onClearAll={handleClearAll}
              onReverseOrder={handleReverseOrder}
              onExport={handleExport}
              onOpenPdfToWord={() => setIsPdfToWordOpen(true)}
            />

            {/* Instruction Banner with Quick Tips */}
            <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 pt-3 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-black dark:text-white">
              <div className="flex items-center gap-2 bg-blue-100 dark:bg-blue-950 px-3 py-1.5 neo-border">
                <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 stroke-[2.5] shrink-0" />
                <span>
                  Tip: Drag to reorder, click <strong>"Move To..."</strong> to jump across 100+ pages, or click any thumbnail to <strong>Edit / Crop</strong>.
                </span>
              </div>
              <span className="font-black uppercase text-blue-700 dark:text-blue-400">
                {pages.length} PAGE{pages.length !== 1 ? 'S' : ''} READY
              </span>
            </div>

            {/* Pages Layout Container: Grid Mode vs List Mode */}
            <div className="flex-1 max-w-7xl mx-auto w-full p-3 sm:p-6">
              {viewMode === 'grid' ? (
                /* GRID VIEW */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-5">
                  {pages.map((page, index) => (
                    <PageCard
                      key={page.id}
                      page={page}
                      index={index}
                      totalPages={pages.length}
                      isSelected={selectedPageIndices.has(index)}
                      onSelect={handleSelectPage}
                      onRotate={handleRotatePage}
                      onDelete={handleDeletePage}
                      onDuplicate={handleDuplicatePage}
                      onEdit={(p) => setEditingPage(p)}
                      onMoveTo={(fromIdx) => setMovingPageIndex(fromIdx)}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                      onDrop={handleDrop}
                      isDragging={draggedPageIndex === index}
                      isDragOver={dragOverIndex === index}
                    />
                  ))}
                </div>
              ) : (
                /* LIST VIEW (Optimized for large 50-100+ page documents) */
                <div className="space-y-2.5">
                  {pages.map((page, index) => (
                    <PageListItem
                      key={page.id}
                      page={page}
                      index={index}
                      totalPages={pages.length}
                      isSelected={selectedPageIndices.has(index)}
                      onSelect={handleSelectPage}
                      onRotate={handleRotatePage}
                      onDelete={handleDeletePage}
                      onDuplicate={handleDuplicatePage}
                      onEdit={(p) => setEditingPage(p)}
                      onMoveTo={(fromIdx) => setMovingPageIndex(fromIdx)}
                      onMoveQuick={handleMovePageToIndex}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                      onDrop={handleDrop}
                      isDragging={draggedPageIndex === index}
                      isDragOver={dragOverIndex === index}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Loading overlay during file ingestion */}
      {isLoadingFiles && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center space-y-4 p-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-600 text-white neo-border-3 neo-shadow-lg flex items-center justify-center">
            <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 animate-spin stroke-[2.5]" />
          </div>
          <div className="text-center space-y-1 bg-white dark:bg-black p-4 neo-border-3 neo-shadow max-w-sm w-full">
            <h3 className="text-sm sm:text-base font-black uppercase text-black dark:text-white">Importing Documents</h3>
            <p className="text-xs font-bold text-blue-600 dark:text-blue-400">{loadingStatus || 'Processing...'}</p>
          </div>
        </div>
      )}

      {/* Move To Position Modal (Solves 100-page scrolling issue!) */}
      {movingPageIndex !== null && movingPageIndex >= 0 && movingPageIndex < pages.length && (
        <MoveToModal
          page={pages[movingPageIndex]}
          fromIndex={movingPageIndex}
          totalPages={pages.length}
          isOpen={true}
          onClose={() => setMovingPageIndex(null)}
          onMove={handleMovePageToIndex}
        />
      )}

      {/* Page Editor & Crop Modal */}
      {editingPage && (
        <PageEditorModal
          page={editingPage}
          pageNumber={editingPageIndex + 1}
          totalPages={pages.length}
          isOpen={true}
          onClose={() => setEditingPage(null)}
          onSave={handleSavePageEdits}
        />
      )}

      {/* PDF to Word (.docx) Modal with OCR */}
      {isPdfToWordOpen && (
        <PdfToWordModal
          pages={pages}
          filesMap={filesMap}
          isOpen={true}
          onClose={() => setIsPdfToWordOpen(false)}
          onSuccess={() => {
            try {
              confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#2563eb', '#0284c7', '#000000', '#ffffff'],
              });
            } catch {}
          }}
        />
      )}

      {/* Footer */}
      <footer className="border-t-3 border-black dark:border-white py-5 sm:py-6 px-4 text-center bg-white dark:bg-black">
        <p className="text-xs font-black uppercase tracking-wider text-black dark:text-white">
          PDFWonder • By Samsco Communications • 100% private in-browser document processing
        </p>
      </footer>
    </div>
  );
}

export default App;
