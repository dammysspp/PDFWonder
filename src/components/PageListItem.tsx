import React from 'react';
import {
  RotateCw,
  RotateCcw,
  Trash2,
  Edit3,
  GripVertical,
  Copy,
  FileText,
  Image as ImageIcon,
  ArrowRightLeft,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import type { PDFPageItem } from '../types';

interface PageListItemProps {
  page: PDFPageItem;
  index: number;
  totalPages: number;
  isSelected: boolean;
  onSelect: (index: number, e: React.MouseEvent) => void;
  onRotate: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onEdit: (page: PDFPageItem) => void;
  onMoveTo: (fromIndex: number) => void;
  onMoveQuick: (fromIndex: number, toIndex: number) => void;
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  isDragging: boolean;
  isDragOver: boolean;
}

export const PageListItem: React.FC<PageListItemProps> = ({
  page,
  index,
  totalPages,
  isSelected,
  onSelect,
  onRotate,
  onDelete,
  onDuplicate,
  onEdit,
  onMoveTo,
  onMoveQuick,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  isDragging,
  isDragOver,
}) => {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDragEnd={onDragEnd}
      onDrop={(e) => onDrop(e, index)}
      onClick={(e) => onSelect(index, e)}
      tabIndex={0}
      role="button"
      aria-label={`Page ${index + 1}: ${page.sourceFileName}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(index, e as unknown as React.MouseEvent);
        }
      }}
      className={`group relative flex items-center justify-between gap-3 sm:gap-4 p-2.5 sm:p-3 neo-border-3 transition-all duration-150 select-none cursor-pointer ${
        isSelected
          ? 'bg-blue-100 dark:bg-blue-950/80 neo-shadow-lg ring-3 ring-blue-600 -translate-x-0.5 -translate-y-0.5'
          : 'bg-white dark:bg-black neo-shadow hover:-translate-x-0.5 hover:-translate-y-0.5'
      } ${isDragging ? 'opacity-30 scale-98' : 'opacity-100'} ${
        isDragOver ? 'bg-blue-200 dark:bg-blue-900 ring-4 ring-blue-600 scale-101' : ''
      }`}
    >
      {/* Left side: Grip handle, Page Number badge, Thumbnail preview, File Info */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="cursor-grab active:cursor-grabbing text-black dark:text-white p-1 hover:bg-slate-200 dark:hover:bg-slate-800 neo-border"
          title="Drag to reorder"
          aria-hidden="true"
        >
          <GripVertical className="w-4 h-4 stroke-[2.5]" />
        </div>

        <span className="flex items-center justify-center w-8 h-8 neo-border bg-blue-600 text-white text-xs sm:text-sm font-black shrink-0">
          {index + 1}
        </span>

        {/* Thumbnail Preview (Clickable to Edit/Annotate) */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onEdit(page);
          }}
          className="relative w-14 sm:w-16 h-18 sm:h-20 bg-slate-100 dark:bg-slate-900 neo-border shrink-0 overflow-hidden flex items-center justify-center cursor-pointer group/thumb hover:ring-2 hover:ring-blue-600"
          title="Click to Annotate or Crop"
        >
          <img
            src={page.thumbnailUrl}
            alt={`Page ${index + 1}`}
            className="max-w-full max-h-full object-contain pointer-events-none transition-transform duration-150"
            style={{ transform: `rotate(${page.rotation}deg)` }}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-blue-600/70 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
            <Edit3 className="w-4 h-4 stroke-[2.5]" />
          </div>
          {page.rotation !== 0 && (
            <span className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-black bg-blue-600 text-white">
              {page.rotation}°
            </span>
          )}
        </div>

        {/* Metadata */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs sm:text-sm font-black text-black dark:text-white truncate max-w-[140px] sm:max-w-xs md:max-w-md">
              {page.sourceFileName}
            </p>
            {page.annotations && page.annotations.length > 0 && (
              <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 neo-border shrink-0">
                Edited
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-[11px] font-bold text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1">
              {page.sourceType === 'image' ? (
                <>
                  <ImageIcon className="w-3 h-3 text-blue-600" /> Image
                </>
              ) : (
                <>
                  <FileText className="w-3 h-3 text-blue-600" /> PDF Sheet
                </>
              )}
            </span>
            <span>•</span>
            <span>{Math.round(page.width)} × {Math.round(page.height)} pt</span>
          </div>
        </div>
      </div>

      {/* Right side: Quick Move Up/Down, Jump To Position, Rotate, Edit, Duplicate, Delete */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
        {/* Move up / down by 1 */}
        <button
          onClick={() => onMoveQuick(index, Math.max(0, index - 1))}
          disabled={index === 0}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-black dark:text-white disabled:opacity-30 disabled:pointer-events-none"
          title="Move up one position"
          aria-label={`Move page ${index + 1} up`}
        >
          <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        <button
          onClick={() => onMoveQuick(index, Math.min(totalPages - 1, index + 1))}
          disabled={index === totalPages - 1}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-black dark:text-white disabled:opacity-30 disabled:pointer-events-none"
          title="Move down one position"
          aria-label={`Move page ${index + 1} down`}
        >
          <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Jump / Move To Position (Solves 100-page scrolling issue!) */}
        <button
          onClick={() => onMoveTo(index)}
          className="px-2 py-1.5 neo-border neo-btn bg-blue-600 text-white font-black text-[11px] uppercase flex items-center gap-1"
          title={`Move page ${index + 1} to a specific position`}
          aria-label={`Jump page ${index + 1} to position`}
        >
          <ArrowRightLeft className="w-3 h-3 stroke-[2.5]" />
          <span className="hidden sm:inline">Move To...</span>
        </button>

        <div className="h-5 w-[2px] bg-black dark:bg-white mx-0.5 hidden sm:block" />

        {/* Rotate Left / Right */}
        <button
          onClick={() => onRotate(page.id, -90)}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-black dark:text-white"
          title="Rotate Left (-90°)"
          aria-label="Rotate counter-clockwise 90 degrees"
        >
          <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        <button
          onClick={() => onRotate(page.id, 90)}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-black dark:text-white"
          title="Rotate Right (+90°)"
          aria-label="Rotate clockwise 90 degrees"
        >
          <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Edit / Crop Button (Directly visible!) */}
        <button
          onClick={() => onEdit(page)}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 font-bold"
          title="Annotate & Crop"
          aria-label="Annotate and crop page"
        >
          <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Duplicate */}
        <button
          onClick={() => onDuplicate(page.id)}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 text-black dark:text-white hidden sm:flex"
          title="Duplicate Page"
          aria-label="Duplicate page"
        >
          <Copy className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        {/* Delete */}
        <button
          onClick={() => onDelete(page.id)}
          className="p-1.5 neo-border neo-btn bg-white dark:bg-slate-900 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-black dark:text-white"
          title="Delete Page"
          aria-label="Delete page"
        >
          <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
