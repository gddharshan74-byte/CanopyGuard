"use client";

import React, { useId } from "react";
import Link from "next/link";
import { Database, Download, Map, MapPin, SlidersHorizontal } from "lucide-react";
import type { TreeExplorerFiltersMetadata } from "@/types/trees";

interface TreeExplorerHeaderProps {
  totalMatching: number;
  isFetching: boolean;
  filtersMeta?: TreeExplorerFiltersMetadata;
  datasetReleaseId: string;
  onDatasetReleaseChange: (val: string) => void;
  locality: string;
  onLocalityChange: (val: string) => void;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  canExport: boolean;
  onExportCsv: () => void;
  exporting: boolean;
}

export function TreeExplorerHeader({
  totalMatching,
  isFetching,
  filtersMeta,
  datasetReleaseId,
  onDatasetReleaseChange,
  locality,
  onLocalityChange,
  showAdvanced,
  onToggleAdvanced,
  canExport,
  onExportCsv,
  exporting,
}: TreeExplorerHeaderProps) {
  const releaseId = useId();
  const localityId = useId();

  const releases = filtersMeta?.dataset_releases ?? [];
  const localities = filtersMeta?.wards ?? [];

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
            CANOPYGUARD / TREE EXPLORER
          </p>
          <h1
            className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]"
            style={{ textWrap: "balance" }}
          >
            Tree Explorer
          </h1>
          <p
            className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#55645c]"
            style={{ textWrap: "pretty" }}
          >
            Explore Bengaluru&apos;s urban tree inventory, investigate individual tree records and
            discover the history of each mapped tree.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md border border-[#dce3dc] bg-[#f6f7f2] px-3 py-1.5 font-mono text-xs tabular-nums text-[#1d2924]">
            {isFetching ? "Querying..." : `${totalMatching.toLocaleString("en-IN")} matching trees`}
          </span>

          <Link
            href={
              locality && locality !== "all"
                ? `/explore?ward_name=${encodeURIComponent(locality)}`
                : "/explore"
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#174b39] hover:bg-[#f6f7f2] min-h-[38px]"
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            GIS Map View
          </Link>

          {canExport ? (
            <button
              type="button"
              onClick={onExportCsv}
              disabled={exporting || totalMatching === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-3.5 py-2 text-xs font-semibold text-[#f6f7f2] hover:bg-[#174b39] disabled:opacity-50 min-h-[38px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
          ) : (
            <Link
              href="/login"
              title="Sign in to export CSV inventory"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3.5 py-2 text-xs font-medium text-[#55645c] hover:text-[#0e2219] min-h-[38px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in to Export
            </Link>
          )}
        </div>
      </div>

      {/* Primary Quick Selectors */}
      <div className="mt-6 pt-5 border-t border-[#dce3dc] grid gap-4 sm:grid-cols-2 lg:grid-cols-3 items-end">
        <div>
          <label
            htmlFor={releaseId}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5"
          >
            <Database className="h-3 w-3 text-[#2e6f40]" aria-hidden="true" />
            Dataset Release
          </label>
          <select
            id={releaseId}
            value={datasetReleaseId}
            onChange={(e) => onDatasetReleaseChange(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-sm text-[#1d2924] min-h-[40px]"
          >
            <option value="all">All dataset releases</option>
            {releases.map((rel) => (
              <option key={rel.id} value={rel.id}>
                {rel.name} (v{rel.version}){rel.is_simulated ? " · Demo" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={localityId}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c] mb-1.5"
          >
            <MapPin className="h-3 w-3 text-[#2e6f40]" aria-hidden="true" />
            Ward / Locality
          </label>
          <select
            id={localityId}
            value={locality}
            onChange={(e) => onLocalityChange(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-sm text-[#1d2924] min-h-[40px]"
          >
            <option value="all">All Bengaluru wards</option>
            {localities.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-start sm:justify-end">
          <button
            type="button"
            onClick={onToggleAdvanced}
            aria-expanded={showAdvanced}
            className="inline-flex items-center gap-2 rounded-lg border border-[#dce3dc] bg-white px-4 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[40px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
            {showAdvanced ? "Hide Advanced Filters" : "Show Advanced Filters"}
          </button>
        </div>
      </div>
    </section>
  );
}
