"use client";

import React from "react";
import type { RiskDashboardResponse } from "@/types/risk";
import { CardSkeleton } from "@/components/dashboard/DashboardShared";

interface RiskKPIGridProps {
  kpis?: RiskDashboardResponse["kpis"];
  isLoading: boolean;
  activeFilterKey: string;
  onSelectFilter: (filter: { tier?: string; reviewStatus?: string; pendingOnly?: boolean; key: string }) => void;
}

export function RiskKPIGrid({
  kpis,
  isLoading,
  activeFilterKey,
  onSelectFilter,
}: RiskKPIGridProps) {
  if (isLoading || !kpis) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {Array.from({ length: 8 }).map((_, idx) => (
          <CardSkeleton key={idx} heightClass="h-24" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      key: "pending",
      label: "Pending Assessments",
      value: kpis.pending_assessments,
      filter: { pendingOnly: true, key: "pending" },
    },
    {
      key: "draft",
      label: "In Progress",
      value: kpis.in_progress,
      filter: { reviewStatus: "draft", key: "draft" },
    },
    {
      key: "awaiting_review",
      label: "Awaiting Review",
      value: kpis.awaiting_review,
      filter: { reviewStatus: "pending_review", key: "awaiting_review" },
    },
    {
      key: "completed",
      label: "Reviewed & Approved",
      value: kpis.completed,
      filter: { reviewStatus: "approved", key: "completed" },
    },
    {
      key: "very_high",
      label: "Very High / Critical",
      value: kpis.very_high_or_critical,
      filter: { tier: "critical", key: "very_high" },
      danger: kpis.very_high_or_critical > 0,
    },
    {
      key: "high",
      label: "High Classification",
      value: kpis.high_classification,
      filter: { tier: "high", key: "high" },
    },
    {
      key: "moderate",
      label: "Medium / Moderate",
      value: kpis.medium_or_moderate,
      filter: { tier: "moderate", key: "moderate" },
    },
    {
      key: "reassessment",
      label: "Reassessment Required",
      value: kpis.reassessment_required,
      filter: { reviewStatus: "returned_for_inspection", key: "reassessment" },
      danger: kpis.reassessment_required > 0,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
      {cards.map((card) => {
        const isActive = activeFilterKey === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() =>
              onSelectFilter(isActive ? { key: "" } : card.filter)
            }
            aria-pressed={isActive}
            className={`text-left rounded-xl border p-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] ${
              isActive
                ? "border-[#143d2c] bg-[#f1f6f1]"
                : "border-[#dce3dc] bg-white hover:border-[#2e6f40]/60"
            }`}
          >
            <p className="text-[11px] font-medium text-[#55645c] leading-tight">{card.label}</p>
            <p
              className={`mt-2 text-2xl font-semibold tabular-nums ${
                card.danger ? "text-[#b54747]" : "text-[#0e2219]"
              }`}
            >
              {card.value}
            </p>
          </button>
        );
      })}
    </div>
  );
}
