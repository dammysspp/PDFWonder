import React, { useRef, useState } from 'react';
import { UploadCloud, FileUp, Image as ImageIcon, Sparkles } from 'lucide-react';

interface FileDropzoneProps {
  onFilesAdded: (files: File[]) => void;
  isLoading: boolean;
  compact?: boolean;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFilesAdded,
  isLoading,
  compact = false,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      onFilesAdded(files);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesAdded(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  if (compact) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 neo-border font-black text-xs sm:text-sm cursor-pointer transition-all neo-btn shrink-0 ${
          isDragOver
            ? 'bg-blue-200 dark:bg-blue-900 translate-x-1 translate-y-1'
            : 'bg-white dark:bg-black text-black dark:text-white hover:bg-blue-50 dark:hover:bg-slate-900'
        }`}
        role="button"
        tabIndex={0}
        aria-label="Add more PDF documents or image files"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
          className="hidden"
          onChange={handleFileInputChange}
          disabled={isLoading}
        />
        <FileUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
        <span>+ Add Files</span>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label="Upload files: Drag and drop PDFs or images here or click to select from your device"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInputRef.current?.click();
        }
      }}
      className={`relative w-full max-w-3xl mx-auto neo-border-3 neo-shadow-lg p-6 sm:p-10 md:p-12 text-center cursor-pointer transition-all duration-150 ${
        isDragOver
          ? 'bg-blue-100 dark:bg-blue-950/60 translate-x-1 translate-y-1'
          : 'bg-white dark:bg-black hover:bg-blue-50/50 dark:hover:bg-slate-900/40'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
        className="hidden"
        onChange={handleFileInputChange}
        disabled={isLoading}
      />

      <div className="flex flex-col items-center justify-center space-y-3.5">
        <div className="relative">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-600 text-white neo-border-3 neo-shadow flex items-center justify-center">
            <UploadCloud className="w-8 h-8 sm:w-10 sm:h-10 stroke-[2.5]" />
          </div>
          <div className="absolute -top-2 -right-2 bg-white text-black neo-border p-1 neo-shadow-sm font-black">
            <Sparkles className="w-4 h-4 text-blue-600 fill-current" />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-black dark:text-white tracking-tight uppercase">
            Drop PDFs & Images Here
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 max-w-md mx-auto">
            Merge multiple PDFs, mix with PNG, JPG or WebP images, rotate, crop, draw, and easily reorder pages.
          </p>
        </div>

        <div className="pt-1">
          <div className="px-6 py-2.5 sm:px-7 sm:py-3 neo-border-3 neo-shadow bg-blue-600 hover:bg-blue-700 text-white font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2">
            <FileUp className="w-4 h-4 stroke-[2.5]" />
            <span>Select Files From Device</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs font-bold text-black dark:text-white pt-2">
          <span className="flex items-center gap-1.5 bg-blue-100 dark:bg-blue-950/80 px-2.5 py-1 neo-border text-[11px] sm:text-xs">
            <FileUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> PDF Documents
          </span>
          <span className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2.5 py-1 neo-border text-[11px] sm:text-xs">
            <ImageIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> JPG, PNG, WebP
          </span>
          <span className="bg-black text-white dark:bg-white dark:text-black px-2.5 py-1 font-black uppercase text-[10px] sm:text-[11px]">
            100% Client-Side & Private
          </span>
        </div>
      </div>
    </div>
  );
};
