"use client";

import React from "react";
import Link from "next/link";
import type { CaseDetail } from "@/types/cases";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

export function RiskSummary({ detail }: { detail: CaseDetail }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-3">
      <h2 className="text-base font-semibold text-[#0e2219]">
        Structural Risk Assessments ({detail.risk_assessments.length})
      </h2>

      {detail.risk_assessments.length === 0 ? (
        <p className="text-xs text-[#55645c]">
          No completed structural risk assessment linked to this case yet.
        </p>
      ) : (
        <ul className="space-y-2.5 text-xs">
          {detail.risk_assessments.map((ra) => (
            <li
              key={ra.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-[#55645c]">{ra.methodology_version}</span>
                <span className="rounded bg-[#b7791f]/15 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#8a5812]">
                  {ra.risk_tier} · Score {ra.composite_risk_score}
                </span>
              </div>
              <p className="text-[#1d2924]">{ra.recommended_action}</p>
              <p className="text-[11px] text-[#55645c]">{formatUtcDate(ra.created_at)}</p>
              <Link
                href={`/app/risk-assessments/${ra.id}`}
                className="inline-flex rounded-lg bg-[#0e2219] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#174b39]"
              >
                Open Risk Assessment
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
