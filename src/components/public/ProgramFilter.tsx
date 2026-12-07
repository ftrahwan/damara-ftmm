'use client';

import React from 'react';
import { FTMM_PRODI_LIST } from '@/lib/mock-data';
import { Bookmark } from 'lucide-react';

interface ProgramFilterProps {
  selectedTag: string;
  onSelectTag: (tag: string) => void;
  bookmarkCount?: number;
}

export function ProgramFilter({
  selectedTag,
  onSelectTag,
  bookmarkCount = 0,
}: ProgramFilterProps) {
  const prodis = ['Semua', ...FTMM_PRODI_LIST.map((p) => p.name)];

  return (
    <div className="mx-auto w-full max-w-[496px] overflow-x-auto py-0.5 no-scrollbar">
      <div className="flex min-w-max items-center justify-start gap-2 px-0.5 py-0.5 sm:justify-center">
        {prodis.map((name) => {
          const isSelected =
            selectedTag === name ||
            (name === 'Semua' && (!selectedTag || selectedTag === 'all'));

          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectTag(name === 'Semua' ? 'all' : name)}
              className={`rounded-full border px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer select-none active:scale-95 ${
                isSelected
                  ? 'border-[#D9B26A]/30 bg-[#B07A3C] text-[#FAFAFA] shadow-[inset_2px_2px_2px_-2px_#D9B26A,inset_-2px_-2px_2px_-2px_#D9B26A]'
                  : 'border-[#D9B26A]/15 bg-[rgba(91,58,30,0.5)] text-[#DEBE7E] hover:bg-[rgba(91,58,30,0.65)] hover:text-[#FAFAFA]'
              }`}
            >
              {name}
            </button>
          );
        })}

        {/* Bookmark Tab */}
        {bookmarkCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectTag('saved')}
            className={`inline-flex cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-bold transition-colors active:scale-95 ${
              selectedTag === 'saved'
                ? 'border-[#D9B26A]/30 bg-[#B07A3C] text-[#FAFAFA] shadow-[inset_2px_2px_2px_-2px_#D9B26A,inset_-2px_-2px_2px_-2px_#D9B26A]'
                : 'border-[#D9B26A]/15 bg-[rgba(91,58,30,0.5)] text-[#DEBE7E] hover:bg-[rgba(91,58,30,0.65)] hover:text-[#FAFAFA]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 fill-current text-[#DEBE7E]" />
            <span>Tersimpan ({bookmarkCount})</span>
          </button>
        )}
      </div>
    </div>
  );
}
