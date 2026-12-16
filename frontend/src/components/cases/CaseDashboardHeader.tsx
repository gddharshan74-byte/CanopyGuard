"use client";

import React, { useId } from "react";
import { Download, RefreshCw, Search } from "lucide-react";

interface CaseDashboardHeaderProps {
  search: string;
  onSearchChange: (val: string) => void;
  locality: string;
  onLocalityChange: (val: string) => void;
  dateRange: string;
  onDateRangeChange: (val: string) => void;
  localities: string[];
  isFetching: boolean;
  onRefresh: () => void;
  canExport: boolean;
  onExportCsv: () => void;
}

export function CaseDashboardHeader({
  search,
  onSearchChange,
  locality,
  onLocalityChange,
  dateRange,
  onDateRangeChange,
  localities,
  isFetching,
  onRefresh,
  canExport,
  onExportCsv,
}: CaseDashboardHeaderProps) {
  const searchId = useId();
  const locId = useId();
  const dateId = useId();

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
            CANOPYGUARD / CASE MANAGEMENT
          </p>
          <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]">
            Environmental Case Management
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#55645c]">
            Review citizen reports, coordinate field inspections and ensure every reported urban
            tree concern receives an appropriate response.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canExport && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[38px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50 min-h-[38px]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin cg-animate-spin" : ""}`}
              aria-hidden="true"
            />
            {isFetching ? "Refreshing..." : "Refresh Queue"}
          </button>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-[#dce3dc] grid gap-4 sm:grid-cols-3 items-end">
        <div>
          <label htmlFor={searchId} className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5">
            Search Reference or Tree ID
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#55645c]" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="CG-..., SIM-BLR-..., or ward..."
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] pl-9 pr-3 py-2 text-xs text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none min-h-[38px]"
            />
          </div>
        </div>

        <div>
          <label htmlFor={locId} className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5">
            Locality / Ward
          </label>
          <select
            id={locId}
            value={locality}
            onChange={(e) => onLocalityChange(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
          >
            <option value="all">All localities</option>
            {localities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={dateId} className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5">
            Submission Window
          </label>
          <select
            id={dateId}
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
          >
            <option value="all">All recorded cases</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>
    </section>
  );
}
