"use client";

import React from "react";

const TABS = [
  { id: "all", label: "All Cases" },
  { id: "new", label: "New" },
  { id: "under_review", label: "Under Review" },
  { id: "needs_information", label: "Needs Info" },
  { id: "assigned", label: "Assigned" },
  { id: "awaiting_inspection", label: "Awaiting Inspection" },
  { id: "awaiting_assessment", label: "Awaiting Assessment" },
  { id: "awaiting_decision", label: "Awaiting Decision" },
  { id: "action_in_progress", label: "Action in Progress" },
  { id: "resolved", label: "Resolved" },
  { id: "closed", label: "Closed" },
];

export function CaseInbox({
  activeTab,
  onTabChange,
  tabCounts,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabCounts?: Record<string, number>;
}) {
  return (
    <div
      role="tablist"
      aria-label="Case inbox stages"
      className="flex flex-wrap gap-1.5 rounded-xl border border-[#dce3dc] bg-white p-2"
    >
      {TABS.map((t) => {
        const count = tabCounts?.[t.id] ?? 0;
        const active = activeTab === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onTabChange(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-[#0e2219] text-white"
                : "text-[#55645c] hover:bg-[#f6f7f2] hover:text-[#0e2219]"
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                active ? "bg-white/15 text-white" : "bg-[#f6f7f2] text-[#55645c]"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
