"use client";

import React, { useId } from "react";

interface CaseFiltersProps {
  category: string;
  onCategoryChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
  officerId: string;
  onOfficerIdChange: (v: string) => void;
  priority: string;
  onPriorityChange: (v: string) => void;
  overdueOnly: boolean;
  onOverdueOnlyChange: (v: boolean) => void;
  categories: string[];
  statuses: string[];
  officers: Array<{ id: string; name: string }>;
  onReset: () => void;
}

export function CaseFilters({
  category,
  onCategoryChange,
  statusFilter,
  onStatusFilterChange,
  officerId,
  onOfficerIdChange,
  priority,
  onPriorityChange,
  overdueOnly,
  onOverdueOnlyChange,
  categories,
  statuses,
  officers,
  onReset,
}: CaseFiltersProps) {
  const catId = useId();
  const stId = useId();
  const offId = useId();
  const prId = useId();
  const ovId = useId();

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#dce3dc] bg-white p-4">
      <div>
        <label htmlFor={catId} className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
          Issue Category
        </label>
        <select
          id={catId}
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs min-h-[36px]"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={stId} className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
          Internal Status
        </label>
        <select
          id={stId}
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs min-h-[36px]"
        >
          <option value="all">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={offId} className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
          Assigned Officer
        </label>
        <select
          id={offId}
          value={officerId}
          onChange={(e) => onOfficerIdChange(e.target.value)}
          className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs min-h-[36px]"
        >
          <option value="all">All officers</option>
          {officers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={prId} className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
          Triage Priority
        </label>
        <select
          id={prId}
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs min-h-[36px]"
        >
          <option value="all">All priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </div>

      <label htmlFor={ovId} className="inline-flex items-center gap-2 text-xs font-medium min-h-[36px] px-1 cursor-pointer">
        <input
          id={ovId}
          type="checkbox"
          checked={overdueOnly}
          onChange={(e) => onOverdueOnlyChange(e.target.checked)}
          className="h-4 w-4 accent-[#b54747]"
        />
        Overdue only
      </label>

      <button
        type="button"
        onClick={onReset}
        className="ml-auto text-xs font-semibold text-[#2e6f40] hover:underline min-h-[36px]"
      >
        Reset filters
      </button>
    </div>
  );
}
