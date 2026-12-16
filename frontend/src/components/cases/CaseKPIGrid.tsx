"use client";

import React from "react";
import type { CaseAnalyticsOverview } from "@/types/cases";
import { CardSkeleton } from "@/components/dashboard/DashboardShared";

interface CaseKPIGridProps {
  overview?: CaseAnalyticsOverview;
  isLoading: boolean;
  onSelectTab: (tab: string, overdueOnly?: boolean) => void;
}

export function CaseKPIGrid({ overview, isLoading, onSelectTab }: CaseKPIGridProps) {
  if (isLoading || !overview) {
    return (
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {Array.from({ length: 8 }).map((_, idx) => (
          <CardSkeleton key={idx} heightClass="h-24" />
        ))}
      </div>
    );
  }

  const cards = [
    { label: "Newly Submitted", value: overview.newly_submitted, tab: "new" },
    { label: "Awaiting Review", value: overview.awaiting_review, tab: "under_review" },
    { label: "Awaiting Inspection", value: overview.awaiting_inspection, tab: "awaiting_inspection" },
    { label: "Inspection In Progress", value: overview.inspection_in_progress, tab: "assigned" },
    { label: "Awaiting Risk Review", value: overview.awaiting_risk_review, tab: "awaiting_assessment" },
    { label: "Action Required", value: overview.action_required, tab: "awaiting_decision" },
    { label: "Overdue Cases", value: overview.overdue_cases, tab: "all", overdue: true, danger: overview.overdue_cases > 0 },
    { label: "Verified & Closed", value: overview.verified_and_closed, tab: "resolved" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
      {cards.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={() => onSelectTab(c.tab, Boolean(c.overdue))}
          className="text-left rounded-xl border border-[#dce3dc] bg-white p-3.5 hover:border-[#2e6f40]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
        >
          <p className="text-[11px] font-medium text-[#55645c] leading-tight">{c.label}</p>
          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              c.danger ? "text-[#b54747]" : "text-[#0e2219]"
            }`}
          >
            {c.value}
          </p>
        </button>
      ))}
    </div>
  );
}
