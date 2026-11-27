import React, { useState } from 'react';
import { ArrowRightLeft, X, Check } from 'lucide-react';
import type { PDFPageItem } from '../types';

interface MoveToModalProps {
  page: PDFPageItem;
  fromIndex: number;
  totalPages: number;
  isOpen: boolean;
  onClose: () => void;
  onMove: (fromIndex: number, targetIndex: number) => void;
}

export const MoveToModal: React.FC<MoveToModalProps> = ({
  page,
  fromIndex,
  totalPages,
  isOpen,
  onClose,
  onMove,
}) => {
  const [targetNumber, setTargetNumber] = useState<string>(String(fromIndex + 1));
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(targetNumber, 10);
    if (isNaN(num) || num < 1 || num > totalPages) {
      setErrorMsg(`Please enter a valid page number between 1 and ${totalPages}`);
      return;
    }
    onMove(fromIndex, num - 1);
    onClose();
  };

  const handleQuickJump = (destNumber: number) => {
    onMove(fromIndex, destNumber - 1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-100">
      <div className="bg-white dark:bg-black neo-border-3 neo-shadow-lg p-5 sm:p-6 w-full max-w-md text-black dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-black dark:border-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 text-white neo-border flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-black text-sm uppercase tracking-tight">Move Page Position</h3>
              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                Currently at: <span className="text-blue-600 dark:text-blue-400 font-black">Page {fromIndex + 1}</span> of {totalPages}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 neo-border neo-btn bg-white dark:bg-slate-900"
            aria-label="Close Move Modal"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Thumbnail Snippet */}
        <div className="my-4 p-3 bg-slate-100 dark:bg-slate-900 neo-border flex items-center gap-3">
          <div className="w-12 h-16 bg-white dark:bg-black neo-border overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={page.thumbnailUrl}
              alt={`Page ${fromIndex + 1}`}
              className="max-w-full max-h-full object-contain"
              style={{ transform: `rotate(${page.rotation}deg)` }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black truncate">{page.sourceFileName}</p>
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 mt-0.5">
              Move anywhere in 1 click without dragging through 100 pages!
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="target-page-input" className="block text-xs font-black uppercase mb-1">
              Move to new page position (1 – {totalPages}):
            </label>
            <div className="flex items-center gap-2">
              <input
                id="target-page-input"
                type="number"
                min={1}
                max={totalPages}
                value={targetNumber}
                onChange={(e) => {
                  setTargetNumber(e.target.value);
                  setErrorMsg('');
                }}
                autoFocus
                className="flex-1 px-3 py-2 neo-border bg-white dark:bg-slate-900 text-black dark:text-white font-black text-base outline-none focus:ring-2 focus:ring-blue-600"
                placeholder={`1 to ${totalPages}`}
              />
              <button
                type="submit"
                className="px-5 py-2 neo-border-3 neo-btn bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Move</span>
              </button>
            </div>
            {errorMsg && (
              <p className="text-xs font-bold text-red-600 dark:text-red-400 mt-1">{errorMsg}</p>
            )}
          </div>

          {/* Quick jump presets */}
          <div>
            <p className="text-[11px] font-black uppercase text-slate-600 dark:text-slate-400 mb-1.5">
              Quick Shortcuts:
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs font-black">
              <button
                type="button"
                onClick={() => handleQuickJump(1)}
                disabled={fromIndex === 0}
                className="py-1.5 neo-border neo-btn bg-white dark:bg-slate-900 hover:bg-blue-50 text-black dark:text-white disabled:opacity-30 disabled:pointer-events-none"
              >
                Top (Page 1)
              </button>
              <button
                type="button"
                onClick={() => handleQuickJump(Math.max(1, Math.round(totalPages / 2)))}
                className="py-1.5 neo-border neo-btn bg-white dark:bg-slate-900 hover:bg-blue-50 text-black dark:text-white"
              >
                Middle ({Math.max(1, Math.round(totalPages / 2))})
              </button>
              <button
                type="button"
                onClick={() => handleQuickJump(totalPages)}
                disabled={fromIndex === totalPages - 1}
                className="py-1.5 neo-border neo-btn bg-white dark:bg-slate-900 hover:bg-blue-50 text-black dark:text-white disabled:opacity-30 disabled:pointer-events-none"
              >
                End (Page {totalPages})
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
