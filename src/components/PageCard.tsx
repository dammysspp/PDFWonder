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
  ArrowRightLeft
} from 'lucide-react';
import type { PDFPageItem } from '../types';

interface PageCardProps {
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
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  isDragging: boolean;
  isDragOver: boolean;
}

export const PageCard: React.FC<PageCardProps> = ({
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
      aria-label={`Page ${index + 1} of ${totalPages}: ${page.sourceFileName}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(index, e as unknown as React.MouseEvent);
        }
      }}
      className={`group relative flex flex-col neo-border-3 p-2.5 sm:p-3 transition-all duration-150 select-none cursor-pointer ${
        isSelected
          ? 'bg-blue-100 dark:bg-blue-950/80 neo-shadow-lg ring-3 ring-blue-600 -translate-x-1 -translate-y-1'
          : 'bg-white dark:bg-black neo-shadow hover:-translate-x-0.5 hover:-translate-y-0.5'
      } ${isDragging ? 'opacity-30 scale-95' : 'opacity-100'} ${
        isDragOver ? 'bg-blue-200 dark:bg-blue-900 ring-4 ring-blue-600 scale-102' : ''
      }`}
    >
      {/* Top Header: Badge, Drag Handle, Move-To trigger & Quick Actions */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="flex items-center justify-center w-6 h-6 neo-border bg-blue-600 text-white text-xs font-black">
            {index + 1}
          </span>
          <div
            className="cursor-grab active:cursor-grabbing text-black dark:text-white p-0.5"
            title="Drag to reorder"
            aria-hidden="true"
          >
            <GripVertical className="w-4 h-4 stroke-[2.5]" />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Jump To Position Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMoveTo(index);
            }}
            className="p-1 neo-border bg-white dark:bg-slate-900 hover:bg-blue-600 hover:text-white text-black dark:text-white neo-btn"
            title={`Move page ${index + 1} to specific position`}
            aria-label={`Jump page ${index + 1} to position`}
          >
            <ArrowRightLeft className="w-3 h-3 stroke-[2.5]" />
          </button>

          {page.annotations && page.annotations.length > 0 && (
            <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 neo-border">
              Edited
            </span>
          )}
          {page.sourceType === 'image' ? (
            <span title="Image Page" className="text-black dark:text-white">
              <ImageIcon className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span title="PDF Page" className="text-black dark:text-white">
              <FileText className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>

      {/* Page Preview Thumbnail (Clicking opens Edit/Annotate/Crop Modal) */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onEdit(page);
        }}
        className="relative aspect-[3/4] w-full bg-slate-100 dark:bg-slate-900 neo-border overflow-hidden flex items-center justify-center group/thumb cursor-pointer hover:ring-2 hover:ring-blue-600"
        title="Click to Annotate or Crop"
      >
        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-150"
          style={{ transform: `rotate(${page.rotation}deg)` }}
        >
          <img
            src={page.thumbnailUrl}
            alt={`Page ${index + 1}`}
            className="max-w-full max-h-full object-contain pointer-events-none"
            loading="lazy"
          />
        </div>

        {/* Hover overlay with Edit action */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
          <div className="px-3 py-2 bg-blue-600 text-white font-black text-xs uppercase tracking-wide neo-border neo-shadow-sm flex items-center gap-1.5">
            <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Annotate / Crop</span>
          </div>
        </div>

        {/* Rotation indicator badge if rotated */}
        {page.rotation !== 0 && (
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[10px] font-black bg-blue-600 text-white neo-border">
            {page.rotation}°
          </span>
        )}
      </div>

      {/* File Info */}
      <div className="mt-2.5 px-0.5">
        <p className="text-xs font-bold text-black dark:text-white truncate" title={page.sourceFileName}>
          {page.sourceFileName}
        </p>
      </div>

      {/* Bottom Action Bar: Rotate, Edit, Duplicate, Delete */}
      <div
        className="mt-2 pt-2 border-t-2 border-black dark:border-white flex items-center justify-between text-black dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1">
          <button
            onClick={() => onRotate(page.id, -90)}
            className="p-1.5 neo-border bg-white dark:bg-slate-900 hover:bg-blue-100 dark:hover:bg-blue-900 neo-btn"
            title="Rotate Left (-90°)"
            aria-label="Rotate counter-clockwise 90 degrees"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
          <button
            onClick={() => onRotate(page.id, 90)}
            className="p-1.5 neo-border bg-white dark:bg-slate-900 hover:bg-blue-100 dark:hover:bg-blue-900 neo-btn"
            title="Rotate Right (+90°)"
            aria-label="Rotate clockwise 90 degrees"
          >
            <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
          {/* Explicitly visible Edit / Crop button */}
          <button
            onClick={() => onEdit(page)}
            className="p-1.5 neo-border bg-white dark:bg-slate-900 hover:bg-blue-600 hover:text-white text-blue-600 dark:text-blue-400 neo-btn"
            title="Annotate & Crop Page"
            aria-label="Annotate and crop page"
          >
            <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onDuplicate(page.id)}
            className="p-1.5 neo-border bg-white dark:bg-slate-900 hover:bg-blue-100 dark:hover:bg-blue-900 neo-btn"
            title="Duplicate Page"
            aria-label="Duplicate page"
          >
            <Copy className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
          <button
            onClick={() => onDelete(page.id)}
            className="p-1.5 neo-border bg-white dark:bg-slate-900 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black neo-btn"
            title="Delete Page"
            aria-label="Delete page"
          >
            <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
