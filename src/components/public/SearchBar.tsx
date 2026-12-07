'use client';

import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Temukan Lowongan',
}: SearchBarProps) {
  return (
    <div className="relative mx-auto w-full max-w-[496px]">
      <div className="relative flex h-10 items-center rounded-full border border-[#D9B26A]/25 bg-[rgba(91,58,30,0.5)] shadow-[inset_2px_2px_2px_-2px_#D9B26A,inset_-2px_-2px_2px_-2px_#D9B26A] backdrop-blur-[10px] transition-colors hover:bg-[rgba(91,58,30,0.6)] focus-within:border-[#D9B26A]/60">
        {/* Search Icon */}
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#B07A3C]">
          <Search className="h-3 w-3" />
        </div>

        {/* Capsule Input Field */}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent py-2 pl-8 pr-9 text-xs font-bold text-[#FAFAFA] placeholder:text-[#E5C486] focus:outline-none"
        />

        {/* Clear Button */}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Hapus pencarian"
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-[#DEBE7E] transition-colors hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
