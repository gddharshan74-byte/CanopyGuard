"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";

export function SafetyDisclaimerBanner({ text }: { text?: string }) {
  const message =
    text ||
    "CanopyGuard supports structured inspection and documented risk assessment. Calculated scores depend on the accuracy of field observations and professional judgement. This software does not independently certify structural safety or authorise tree removal.";

  return (
    <aside
      aria-label="Decision-support methodology limitations"
      className="flex items-start gap-3 rounded-xl border border-[#cfd9cf] bg-[#f4f7f3] px-4 py-3 text-xs text-[#2b3b34]"
    >
      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#143d2c]" aria-hidden="true" />
      <p className="leading-relaxed">{message}</p>
    </aside>
  );
}
