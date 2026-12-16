"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpDown, ExternalLink } from "lucide-react";
import type { RiskQueueItem } from "@/types/risk";
import { CardSkeleton, SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

const TIER_STYLES: Record<string, string> = {
  very_high: "bg-red-50 text-red-900 border-red-300",
  critical: "bg-red-50 text-red-900 border-red-300",
  high: "bg-amber-50 text-amber-900 border-amber-300",
  medium: "bg-[#f3ede2] text-[#7a5111] border-[#dfd2b8]",
  moderate: "bg-[#f3ede2] text-[#7a5111] border-[#dfd2b8]",
  low: "bg-[#eaf3eb] text-[#143d2c] border-[#b8d4bc]",
  manual_classification_review: "bg-amber-50 text-amber-900 border-amber-300",
  not_assessed: "bg-[#f6f7f2] text-[#55645c] border-[#dce3dc]",
};

interface AssessmentQueueProps {
  items: RiskQueueItem[];
  isLoading: boolean;
  sortBy: "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference";
  sortDir: "asc" | "desc";
  onSortChange: (col: "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference") => void;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function AssessmentQueue({
  items,
  isLoading,
  sortBy,
  sortDir,
  onSortChange,
  page,
  totalPages,
  totalItems,
  onPageChange,
}: AssessmentQueueProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <CardSkeleton heightClass="h-16" />
        <CardSkeleton heightClass="h-44" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <SectionEmptyState
        title="No assessment records match the current filters"
        description="Complete a field inspection on Page 6 or clear active locality/classification filters to view pending assessments."
      />
    );
  }

  const sortBtn = (
    label: string,
    col: "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference"
  ) => (
    <button
      type="button"
      onClick={() => onSortChange(col)}
      {...({ "aria-description": `Sort by ${label}` } as Record<string, string>)}
      className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider hover:text-[#0e2219] ${
        sortBy === col ? "text-[#143d2c]" : "text-[#55645c]"
      }`}
    >
      <span>{label}</span>
      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
      {sortBy === col && <span className="sr-only">({sortDir})</span>}
    </button>
  );

  return (
    <div className="rounded-2xl border border-[#dce3dc] bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#dce3dc] bg-[#f8faf7]">
              <th scope="col" className="px-4 py-3">
                {sortBtn("Assessment Ref", "assessment_reference")}
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Tree & Case
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Locality & Inspector
              </th>
              <th scope="col" className="px-4 py-3">
                {sortBtn("Score & Tier", "risk_tier")}
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Workflow & Review
              </th>
              <th scope="col" className="px-4 py-3">
                {sortBtn("Date", "submitted_at")}
              </th>
              <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Open
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf1ec] text-sm">
            {items.map((item) => {
              const tierCls = TIER_STYLES[item.risk_tier] ?? TIER_STYLES.not_assessed;
              const targetHref = `/app/risk-assessments/${item.id}`;
              return (
                <tr key={item.id} className="hover:bg-[#fafcf9] transition-colors">
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-mono text-xs font-semibold text-[#143d2c]">
                      {item.assessment_reference}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#6b7b72]">
                      {item.methodology_version}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="font-medium text-[#0e2219]">
                      {item.external_tree_id ?? item.tree_id.slice(0, 8)} ·{" "}
                      {item.species_common ?? "Unknown"}
                    </div>
                    <div className="text-xs text-[#55645c]">
                      {item.case_reference ? `Case ${item.case_reference}` : "Standalone inspection"}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="text-xs font-medium text-[#1d2924]">
                      {item.locality ?? "Unrecorded ward"}
                    </div>
                    <div className="text-[11px] text-[#55645c]">
                      Inspector: {item.inspector_name ?? "Recorded"}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${tierCls}`}>
                      {item.risk_tier === "not_assessed"
                        ? "Not Assessed"
                        : item.risk_tier.replaceAll("_", " ")}
                    </span>
                    {item.composite_risk_score != null && (
                      <div className="mt-1 font-mono text-xs text-[#1d2924] tabular-nums">
                        Score: {item.composite_risk_score}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    <div className="font-medium capitalize text-[#0e2219]">
                      {item.assessment_status.replaceAll("_", " ")}
                    </div>
                    <div className="capitalize text-[#55645c]">
                      Review: {item.review_status.replaceAll("_", " ")}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-[#55645c] tabular-nums">
                    {formatUtcDate(item.submitted_at)}
                  </td>

                  <td className="px-4 py-3.5 align-top text-right">
                    <Link
                      href={targetHref}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#143d2c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a523b]"
                    >
                      {item.assessment_status === "pending_assessment" ? "Calculate" : "Review"}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce3dc] bg-[#f8faf7] px-4 py-3 text-xs text-[#55645c]">
        <span className="tabular-nums">
          Page {page} of {Math.max(1, totalPages)} · {totalItems} assessment item
          {totalItems === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] hover:bg-[#f1f6f1] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] hover:bg-[#f1f6f1] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
