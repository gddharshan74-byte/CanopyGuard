"use client";

import React, { useId } from "react";
import { Search, X } from "lucide-react";

interface TreeSearchProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export function TreeSearch({
  value,
  onChange,
  placeholder = "Search by Official Tree ID, UUID, species name, scientific name, or locality...",
}: TreeSearchProps) {
  const inputId = useId();

  return (
    <div className="relative flex-1">
      <label htmlFor={inputId} className="visually-hidden">
        Search urban trees
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#55645c]"
        aria-hidden="true"
      />
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#dce3dc] bg-white pl-10 pr-9 py-2.5 text-sm text-[#1d2924] placeholder:text-[#55645c] focus:border-[#2e6f40] focus:outline-none min-h-[44px]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear tree search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#55645c] hover:bg-[#f6f7f2] hover:text-[#0e2219]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
