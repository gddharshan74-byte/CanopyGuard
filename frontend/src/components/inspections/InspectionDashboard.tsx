"use client";

import React from "react";
import type { InspectionDashboardResponse } from "@/types/inspections";
import { CardSkeleton } from "@/components/dashboard/DashboardShared";

interface InspectionDashboardProps {
  summary?: InspectionDashboardResponse["summary"];
  activeStatusFilter: string;
  onSelectStatusFilter: (statusFilter: string) => void;
  isLoading: boolean;
}

export function InspectionDashboard({
  summary,
  activeStatusFilter,
  onSelectStatusFilter,
  isLoading,
}: InspectionDashboardProps) {
  if (isLoading || !summary) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, idx) => (
          <CardSkeleton key={idx} heightClass="h-24" />
        ))}
      </div>
    );
  }

  const cards = [
    { label: "Assigned Inspections", value: summary.assigned, filterKey: "" },
    { label: "Pending Acceptance", value: summary.pending_acceptance, filterKey: "assigned" },
    { label: "Scheduled Visits", value: summary.scheduled, filterKey: "accepted" },
    { label: "In Progress", value: summary.in_progress, filterKey: "in_progress" },
    { label: "Completed", value: summary.completed, filterKey: "assessment_completed" },
    {
      label: "Awaiting Risk Assessment",
      value: summary.awaiting_risk_assessment,
      filterKey: "awaiting_risk_assessment",
    },
    {
      label: "Returned",
      value: summary.returned,
      filterKey: "returned",
      alert: summary.returned > 0,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {cards.map((card) => {
        const isActive = activeStatusFilter === card.filterKey;
        return (
          <button
            key={card.label}
            type="button"
            onClick={() => onSelectStatusFilter(card.filterKey)}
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
                card.alert ? "text-[#b54747]" : "text-[#0e2219]"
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
