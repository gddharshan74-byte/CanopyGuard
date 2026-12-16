"use client";

import React, { useId } from "react";
import Link from "next/link";
import { ArrowDownUp, ArrowUpRight } from "lucide-react";
import type { CaseListItem } from "@/types/cases";
import { CasePriorityBadge } from "@/components/cases/CasePriorityBadge";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface CaseTableProps {
  items: CaseListItem[];
  sortBy: string;
  sortDir: "asc" | "desc";
  onSort: (col: string) => void;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}

export function CaseTable({
  items,
  sortBy,
  sortDir,
  onSort,
  selectedIds,
  onToggleSelect,
}: CaseTableProps) {
  const captionId = useId();

  const sortCol = (col: string, label: string) => (
    <th
      scope="col"
      aria-sort={sortBy === col ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
      className="p-0"
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        {...({ "aria-description": "Sortable" } as Record<string, string>)}
        className="flex w-full items-center gap-1 px-3 py-3 text-left font-medium hover:text-[#0e2219]"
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
      <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
        <caption id={captionId} className="visually-hidden">
          Officer Environmental Case Management Queue
        </caption>
        <thead className="border-b border-[#dce3dc] bg-[#f6f7f2] font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
          <tr>
            <th scope="col" className="px-3 py-3">Select</th>
            {sortCol("reference_code", "Case Ref")}
            <th scope="col" className="px-3 py-3 font-medium">Tree ID</th>
            <th scope="col" className="px-3 py-3 font-medium">Category</th>
            {sortCol("ward_name", "Locality")}
            {sortCol("created_at", "Submitted")}
            <th scope="col" className="px-3 py-3 font-medium">Evidence</th>
            {sortCol("internal_status", "Internal Status")}
            {sortCol("operational_priority", "Priority")}
            <th scope="col" className="px-3 py-3 font-medium">Assigned Inspector</th>
            <th scope="col" className="px-3 py-3 font-medium">Next Action</th>
            <th scope="col" className="px-3 py-3 font-medium text-right">Open</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#dce3dc]">
          {items.map((c) => (
            <tr key={c.id} className="hover:bg-[#f6f7f2]/70">
              <td className="px-3 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(c.id)}
                  onChange={() => onToggleSelect(c.id)}
                  aria-label={`Select case ${c.reference_code}`}
                  className="h-4 w-4 accent-[#2e6f40]"
                />
              </td>
              <th scope="row" className="px-3 py-3 font-mono font-semibold text-[#0e2219]">
                <Link href={`/app/reports/${c.id}`} className="hover:underline">
                  {c.reference_code}
                </Link>
                {c.is_overdue && (
                  <span className="ml-1.5 rounded bg-[#b54747]/15 px-1.5 py-0.5 text-[10px] text-[#b54747]">
                    {c.age_days}d overdue
                  </span>
                )}
              </th>
              <td className="px-3 py-3 font-mono text-[#55645c]">
                {c.tree_id ? (
                  <Link href={`/trees/${c.tree_id}`} className="text-[#2e6f40] hover:underline">
                    {c.external_tree_id || c.tree_id.slice(0, 8)}
                  </Link>
                ) : (
                  "Unmatched"
                )}
              </td>
              <td className="px-3 py-3 capitalize text-[#1d2924]">
                {c.category.replaceAll("_", " ")}
              </td>
              <td className="px-3 py-3 text-[#55645c]">{c.ward_name || "Bengaluru"}</td>
              <td className="px-3 py-3 tabular-nums text-[#55645c]">
                {formatUtcDate(c.created_at)}
              </td>
              <td className="px-3 py-3 text-[#55645c]">
                {c.has_evidence ? "Attached" : "None"}
              </td>
              <td className="px-3 py-3">
                <span className="inline-block rounded bg-[#e7ece7] px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                  {c.internal_status.replaceAll("_", " ")}
                </span>
                <div className="mt-0.5 text-[10px] text-[#55645c]">
                  Public: {c.public_status.replaceAll("_", " ")}
                </div>
              </td>
              <td className="px-3 py-3">
                <CasePriorityBadge
                  priority={c.operational_priority}
                  score={c.priority_score}
                  reasons={c.priority_reasons}
                />
              </td>
              <td className="px-3 py-3 text-[#1d2924]">
                {c.assigned_inspector_name || "Unassigned"}
              </td>
              <td className="px-3 py-3 text-[#55645c] max-w-[180px]">{c.next_action}</td>
              <td className="px-3 py-3 text-right">
                <Link
                  href={`/app/reports/${c.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0e2219] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#174b39]"
                >
                  Investigate
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
