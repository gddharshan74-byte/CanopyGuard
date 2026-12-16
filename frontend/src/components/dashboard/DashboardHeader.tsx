"use client";

import React, { useId } from "react";
import { Calendar, Database, MapPin, RefreshCw } from "lucide-react";
import type { DateRangePreset, OverviewResponse } from "@/types/dashboard";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface DashboardHeaderProps {
  locality: string;
  onLocalityChange: (val: string) => void;
  dateRange: DateRangePreset;
  onDateRangeChange: (val: DateRangePreset) => void;
  includeSimulated: boolean;
  onIncludeSimulatedChange: (val: boolean) => void;
  overview?: OverviewResponse;
  isFetching: boolean;
  onRefresh: () => void;
}

export function DashboardHeader({
  locality,
  onLocalityChange,
  dateRange,
  onDateRangeChange,
  includeSimulated,
  onIncludeSimulatedChange,
  overview,
  isFetching,
  onRefresh,
}: DashboardHeaderProps) {
  const localityId = useId();
  const dateRangeId = useId();
  const simulatedId = useId();

  const localities = overview?.available_localities ?? [];
  const meta = overview?.dataset_meta;

  return (
    <section className="mb-7 rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
            CANOPYGUARD / COMMAND CENTRE
          </p>
          <h1
            className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]"
            style={{ textWrap: "balance" }}
          >
            Urban Tree Intelligence
          </h1>
          <p
            className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#55645c]"
            style={{ textWrap: "pretty" }}
          >
            Understand the condition of Bengaluru&apos;s urban trees, monitor environmental reports
            and coordinate evidence-based conservation actions.
          </p>
        </div>

        {/* Metadata Badges (No fake live-data indicators) */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[11px] ${
              meta?.is_simulated
                ? "border-[#b7791f]/35 bg-[#b7791f]/10 text-[#8a5812]"
                : "border-[#2e6f40]/30 bg-[#e7ece7]/60 text-[#174b39]"
            }`}
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            {meta?.version
              ? `Dataset ${meta.version} · ${meta.provenance_type}`
              : "No active census release"}
          </span>

          <span className="inline-flex items-center rounded-md border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 font-mono text-[11px] text-[#55645c] tabular-nums">
            Last updated: {formatUtcDate(overview?.last_updated_at)}
          </span>
        </div>
      </div>

      {/* Filter & Control Toolbar */}
      <div className="mt-6 pt-5 border-t border-[#dce3dc] flex flex-wrap items-end gap-4">
        <div className="min-w-[200px] flex-1 sm:flex-initial">
          <label
            htmlFor={localityId}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5"
          >
            <MapPin className="h-3 w-3 text-[#2e6f40]" aria-hidden="true" />
            Bengaluru Locality
          </label>
          <select
            id={localityId}
            value={locality}
            onChange={(e) => onLocalityChange(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none min-h-[40px]"
          >
            <option value="all">All Bengaluru Localities</option>
            {localities.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[170px] flex-1 sm:flex-initial">
          <label
            htmlFor={dateRangeId}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5"
          >
            <Calendar className="h-3 w-3 text-[#2e6f40]" aria-hidden="true" />
            Observation Window
          </label>
          <select
            id={dateRangeId}
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangePreset)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none min-h-[40px]"
          >
            <option value="all">All recorded dates</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last 12 months</option>
          </select>
        </div>

        <div className="flex items-center min-h-[40px] px-1">
          <input
            id={simulatedId}
            type="checkbox"
            checked={includeSimulated}
            onChange={(e) => onIncludeSimulatedChange(e.target.checked)}
            className="h-4 w-4 rounded border-[#dce3dc] accent-[#2e6f40]"
          />
          <label
            htmlFor={simulatedId}
            className="ml-2 text-xs font-medium text-[#1d2924] cursor-pointer"
          >
            Include simulated demo seed
          </label>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-[#f6f7f2] hover:bg-[#174b39] disabled:opacity-60 min-h-[40px] transition-colors"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin cg-animate-spin" : ""}`}
              aria-hidden="true"
            />
            {isFetching ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
      </div>
    </section>
  );
}
