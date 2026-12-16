"use client";

import React from "react";
import { MetricToggletip } from "@/components/dashboard/DashboardShared";

export function CasePriorityBadge({
  priority,
  score,
  reasons,
}: {
  priority: string;
  score: number;
  reasons: string[];
}) {
  const norm = priority.toLowerCase();
  const styleMap: Record<string, string> = {
    critical: "bg-[#b54747]/15 text-[#b54747] border-[#b54747]/30",
    high: "bg-[#b7791f]/15 text-[#8a5812] border-[#b7791f]/30",
    normal: "bg-[#e7ece7] text-[#174b39] border-[#dce3dc]",
    low: "bg-[#f6f7f2] text-[#55645c] border-[#dce3dc]",
  };

  const explain =
    reasons.length > 0
      ? `Operational triage score ${score}: ${reasons.join("; ")}. (Not a structural hazard rating.)`
      : `Operational triage priority: ${priority}. (Not a structural hazard rating.)`;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
          styleMap[norm] || styleMap.normal
        }`}
      >
        {priority}
      </span>
      <MetricToggletip label={`${priority} triage priority`} content={explain} />
    </span>
  );
}
