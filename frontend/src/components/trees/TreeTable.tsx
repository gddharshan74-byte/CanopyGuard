"use client";

import React, { useId } from "react";
import Link from "next/link";
import { ArrowDownUp, ArrowUpRight } from "lucide-react";
import type { TreeExplorerItem } from "@/types/trees";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface TreeTableProps {
  trees: TreeExplorerItem[];
  sortBy: string;
  sortDir: "asc" | "desc";
  onSort: (col: string) => void;
  selectedCompareIds: string[];
  onToggleCompare: (treeId: string) => void;
}

export function TreeTable({
  trees,
  sortBy,
  sortDir,
  onSort,
  selectedCompareIds,
  onToggleCompare,
}: TreeTableProps) {
  const captionId = useId();

  const sortHeader = (col: string, label: string) => (
    <th
      scope="col"
      aria-sort={
        sortBy === col ? (sortDir === "asc" ? "ascending" : "descending") : undefined
      }
      className="p-0"
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        {...({ "aria-description": "Sortable" } as Record<string, string>)}
        className="flex w-full items-center gap-1 px-3.5 py-3 text-left font-medium hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2e6f40]"
      >
        {label}
        <ArrowDownUp className="h-3 w-3 shrink-0" aria-hidden="true" />
      </button>
    </th>
  );

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="cg-table-region rounded-2xl border border-[#dce3dc] bg-white"
    >
      <table className="w-full min-w-[960px] border-collapse text-left text-xs">
        <caption id={captionId} className="visually-hidden">
          Bengaluru Urban Tree Explorer registry table
        </caption>
        <thead className="border-b border-[#dce3dc] bg-[#f6f7f2] font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
          <tr>
            <th scope="col" className="px-3.5 py-3 font-medium">
              Compare
            </th>
            {sortHeader("external_tree_id", "Official Tree ID")}
            {sortHeader("species_common", "Species")}
            {sortHeader("ward_name", "Locality / Ward")}
            <th scope="col" className="px-3.5 py-3 font-medium">
              Coordinates
            </th>
            {sortHeader("health_status", "Condition")}
            <th scope="col" className="px-3.5 py-3 font-medium">
              Last Observation
            </th>
            <th scope="col" className="px-3.5 py-3 font-medium">
              Operations Status
            </th>
            <th scope="col" className="px-3.5 py-3 font-medium">
              Dataset
            </th>
            <th scope="col" className="px-3.5 py-3 font-medium text-right">
              Profile
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#dce3dc]">
          {trees.map((t) => {
            const checked = selectedCompareIds.includes(t.id);
            const disableCheck = !checked && selectedCompareIds.length >= 3;
            return (
              <tr key={t.id} className="hover:bg-[#f6f7f2]/70">
                <td className="px-3.5 py-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disableCheck}
                    onChange={() => onToggleCompare(t.id)}
                    aria-label={`Select ${t.external_tree_id || t.species_common || t.id} for comparison`}
                    className="h-4 w-4 accent-[#2e6f40] disabled:opacity-40"
                  />
                </td>
                <th scope="row" className="px-3.5 py-3 font-mono font-semibold text-[#0e2219]">
                  <div>{t.external_tree_id || "Unassigned ID"}</div>
                  <div className="text-[10px] font-normal text-[#55645c]">{t.id.slice(0, 8)}</div>
                </th>
                <td className="px-3.5 py-3">
                  <div className="font-semibold text-[#1d2924]">
                    {t.species_common || "Unclassified"}
                  </div>
                  <div className="italic text-[#55645c]">
                    {t.species_scientific || "Botanical name unrecorded"}
                  </div>
                  <span className="mt-1 inline-block rounded bg-[#f6f7f2] px-1.5 py-0.5 text-[10px] text-[#55645c]">
                    {t.native_status}
                  </span>
                </td>
                <td className="px-3.5 py-3">
                  <div className="font-medium text-[#1d2924]">{t.ward_name || "Unspecified"}</div>
                  <div className="text-[#55645c]">{t.locality || "—"}</div>
                </td>
                <td className="px-3.5 py-3 font-mono tabular-nums text-[#55645c]">
                  {t.latitude.toFixed(4)}, {t.longitude.toFixed(4)}
                </td>
                <td className="px-3.5 py-3">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${
                      t.health_status
                        ? "bg-[#e7ece7] text-[#174b39]"
                        : "bg-stone-100 text-[#55645c]"
                    }`}
                  >
                    {t.health_status || "Not recorded"}
                  </span>
                </td>
                <td className="px-3.5 py-3 tabular-nums text-[#55645c]">
                  {formatUtcDate(t.last_observed_at)}
                </td>
                <td className="px-3.5 py-3 space-y-1">
                  <div className="text-[11px] text-[#1d2924]">
                    Reports: <strong>{t.report_count}</strong>
                    {t.latest_report_status ? ` (${t.latest_report_status.replaceAll("_", " ")})` : ""}
                  </div>
                  <div className="text-[11px] text-[#55645c]">
                    Inspections: <strong>{t.inspection_count}</strong>
                    {t.latest_risk_tier ? ` · ${t.latest_risk_tier}` : ""} · WO:{" "}
                    <strong>{t.work_order_count}</strong>
                  </div>
                </td>
                <td className="px-3.5 py-3">
                  <span
                    className={`inline-block rounded px-2 py-0.5 font-mono text-[10px] ${
                      t.is_simulated
                        ? "bg-[#b7791f]/15 text-[#8a5812]"
                        : "bg-[#e7ece7] text-[#174b39]"
                    }`}
                  >
                    v{t.dataset_version || "—"} · {t.is_simulated ? "Demo" : "Official"}
                  </span>
                </td>
                <td className="px-3.5 py-3 text-right">
                  <Link
                    href={`/trees/${t.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0e2219] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#174b39]"
                  >
                    View Profile
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
