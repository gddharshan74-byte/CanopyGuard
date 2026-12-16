"use client";

import React, { useId } from "react";
import { X } from "lucide-react";
import type { TreeExplorerFiltersMetadata, TreeExplorerQueryParams } from "@/types/trees";

interface TreeFiltersProps {
  visible: boolean;
  meta?: TreeExplorerFiltersMetadata;
  draft: TreeExplorerQueryParams;
  onDraftChange: (patch: Partial<TreeExplorerQueryParams>) => void;
  onApply: () => void;
  onClearAll: () => void;
  activeChips: Array<{ key: string; label: string; onRemove: () => void }>;
}

export function TreeFilters({
  visible,
  meta,
  draft,
  onDraftChange,
  onApply,
  onClearAll,
  activeChips,
}: TreeFiltersProps) {
  const speciesId = useId();
  const nativeId = useId();
  const healthId = useId();
  const localityId = useId();
  const reportId = useId();
  const inspId = useId();
  const maintId = useId();
  const minHId = useId();
  const minGId = useId();
  const simId = useId();

  const avail = meta?.field_availability;

  return (
    <div className="space-y-3">
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
            Active filters:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2e6f40]/30 bg-[#e7ece7]/80 px-3 py-1 text-xs font-medium text-[#0e2219] hover:bg-[#dce3dc]"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-[#b54747] hover:underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {visible && (
        <section
          aria-label="Advanced tree filters"
          className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor={speciesId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                Species
              </label>
              <select
                id={speciesId}
                value={draft.species || "all"}
                onChange={(e) => onDraftChange({ species: e.target.value })}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
              >
                <option value="all">All recorded species</option>
                {(meta?.species ?? []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={nativeId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                Origin Classification
              </label>
              <select
                id={nativeId}
                value={draft.native_status || "all"}
                onChange={(e) => onDraftChange({ native_status: e.target.value })}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
              >
                <option value="all">All classifications</option>
                {(meta?.native_statuses ?? []).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            {avail?.has_health_status && (
              <div>
                <label htmlFor={healthId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Recorded Health
                </label>
                <select
                  id={healthId}
                  value={draft.health_status || "all"}
                  onChange={(e) => onDraftChange({ health_status: e.target.value })}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                >
                  <option value="all">All health statuses</option>
                  {(meta?.health_statuses ?? []).map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(meta?.localities?.length ?? 0) > 0 && (
              <div>
                <label htmlFor={localityId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Street / Locality
                </label>
                <select
                  id={localityId}
                  value={draft.locality || "all"}
                  onChange={(e) => onDraftChange({ locality: e.target.value })}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                >
                  <option value="all">All localities</option>
                  {(meta?.localities ?? []).map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {avail?.has_height && (
              <div>
                <label htmlFor={minHId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Min Height (m)
                </label>
                <input
                  id={minHId}
                  type="number"
                  min={0}
                  step="0.5"
                  value={draft.min_height_m ?? ""}
                  onChange={(e) =>
                    onDraftChange({
                      min_height_m: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="e.g. 5"
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                />
              </div>
            )}

            {avail?.has_girth && (
              <div>
                <label htmlFor={minGId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Min Girth (cm)
                </label>
                <input
                  id={minGId}
                  type="number"
                  min={0}
                  step="5"
                  value={draft.min_girth_cm ?? ""}
                  onChange={(e) =>
                    onDraftChange({
                      min_girth_cm: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="e.g. 50"
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                />
              </div>
            )}

            {avail?.has_reports && (
              <div>
                <label htmlFor={reportId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Citizen Report Status
                </label>
                <select
                  id={reportId}
                  value={draft.report_status || "all"}
                  onChange={(e) => onDraftChange({ report_status: e.target.value })}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                >
                  <option value="all">Any</option>
                  <option value="has_reports">Has linked reports</option>
                  <option value="no_reports">No linked reports</option>
                  <option value="submitted">Submitted</option>
                  <option value="inspected">Inspected</option>
                  <option value="verified">Verified</option>
                </select>
              </div>
            )}

            {avail?.has_inspections && (
              <div>
                <label htmlFor={inspId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Inspection / Risk
                </label>
                <select
                  id={inspId}
                  value={draft.inspection_status || "all"}
                  onChange={(e) => onDraftChange({ inspection_status: e.target.value })}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                >
                  <option value="all">Any</option>
                  <option value="inspected">Inspected</option>
                  <option value="uninspected">Not yet inspected</option>
                  <option value="critical">Critical risk</option>
                  <option value="high">High risk</option>
                  <option value="moderate">Moderate risk</option>
                  <option value="low">Low risk</option>
                </select>
              </div>
            )}

            {avail?.has_work_orders && (
              <div>
                <label htmlFor={maintId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                  Maintenance Status
                </label>
                <select
                  id={maintId}
                  value={draft.maintenance_status || "all"}
                  onChange={(e) => onDraftChange({ maintenance_status: e.target.value })}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs text-[#1d2924] min-h-[38px]"
                >
                  <option value="all">Any</option>
                  <option value="open">Open / In Progress</option>
                  <option value="completed">Awaiting verification</option>
                  <option value="verified">Verified</option>
                </select>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#dce3dc] flex flex-wrap items-center justify-between gap-3">
            <label htmlFor={simId} className="inline-flex items-center gap-2 text-xs font-medium text-[#1d2924] cursor-pointer">
              <input
                id={simId}
                type="checkbox"
                checked={draft.include_simulated ?? true}
                onChange={(e) => onDraftChange({ include_simulated: e.target.checked })}
                className="h-4 w-4 accent-[#2e6f40]"
              />
              Include SIMULATED DEMO DATA records
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-medium text-[#1d2924] hover:bg-[#f6f7f2]"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={onApply}
                className="rounded-lg bg-[#2e6f40] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39]"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
