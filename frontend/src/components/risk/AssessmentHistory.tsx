"use client";

import React from "react";
import Link from "next/link";
import { History } from "lucide-react";
import type { RiskAssessmentHistoryItem } from "@/types/risk";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

export function AssessmentHistory({ history }: { history: RiskAssessmentHistoryItem[] }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold text-[#0e2219]">
            Assessment Revision & Tree Risk History ({history.length})
          </h2>
          <p className="text-xs text-[#55645c]">
            Previous calculations are preserved immutably; superseded scores are not extrapolated as
            trends across different methodology versions.
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="text-xs text-[#6b7b72]">
          No previous structural risk assessments stored for this tree.
        </p>
      ) : (
        <ul className="divide-y divide-[#edf1ec] text-xs">
          {history.map((item) => (
            <li
              key={item.id}
              className="py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/app/risk-assessments/${item.id}`}
                    className="font-mono font-semibold text-[#143d2c] hover:underline"
                  >
                    {item.assessment_reference}
                  </Link>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      item.is_active
                        ? "bg-[#eaf3eb] text-[#143d2c]"
                        : "bg-[#f6f7f2] text-[#6b7b72]"
                    }`}
                  >
                    {item.assessment_status}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[#55645c]">
                  {item.methodology_version} · Tier: {item.risk_tier.replaceAll("_", " ")} (
                  {item.composite_risk_score ?? "N/A"})
                </p>
              </div>

              <span className="text-[11px] text-[#6b7b72] tabular-nums">
                {formatUtcDate(item.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
