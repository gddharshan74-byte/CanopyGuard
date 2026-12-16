"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { CaseDetail } from "@/types/cases";
import { CasePriorityBadge } from "@/components/cases/CasePriorityBadge";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface CaseDetailHeaderProps {
  detail: CaseDetail;
  canCoordinate: boolean;
  onStatusChange: (status: string, reason?: string) => Promise<void>;
}

export function CaseDetailHeader({
  detail,
  canCoordinate,
  onStatusChange,
}: CaseDetailHeaderProps) {
  const [nextStatus, setNextStatus] = useState(detail.allowed_next_statuses[0] || "");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleTransition(e: React.FormEvent) {
    e.preventDefault();
    if (!nextStatus) return;
    setSaving(true);
    try {
      await onStatusChange(nextStatus, reason);
      setReason("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold text-[#2e6f40]">
              {detail.reference_code}
            </span>
            <span className="rounded bg-[#e7ece7] px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
              Internal: {detail.internal_status.replaceAll("_", " ")}
            </span>
            <span className="rounded border border-[#dce3dc] bg-[#f6f7f2] px-2 py-0.5 font-mono text-[10px] uppercase text-[#55645c]">
              Public: {detail.public_status.replaceAll("_", " ")}
            </span>
            <CasePriorityBadge
              priority={detail.operational_priority}
              score={detail.priority_score}
              reasons={detail.priority_reasons}
            />
          </div>

          <h1 className="mt-2 font-serif-display text-3xl font-medium text-[#0e2219] capitalize">
            {detail.category.replaceAll("_", " ")}
          </h1>
          <p className="mt-1 text-xs text-[#55645c] tabular-nums">
            Submitted {formatUtcDate(detail.created_at)} · Case age: {detail.age_days} day(s)
            {detail.is_overdue ? " (Overdue SLA)" : ""} · Officer:{" "}
            {detail.assigned_officer_name || "Unassigned"}
          </p>
        </div>

        <Link
          href="/app/reports"
          className="text-xs font-semibold text-[#2e6f40] hover:underline shrink-0"
        >
          ← Back to Case Queue
        </Link>
      </div>

      <p className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3.5 py-2 text-[11px] text-[#55645c]">
        {detail.priority_disclaimer}
      </p>

      {canCoordinate && detail.allowed_next_statuses.length > 0 && (
        <form
          onSubmit={handleTransition}
          className="pt-4 border-t border-[#dce3dc] flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
              Transition Workflow Status
            </label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs min-h-[38px]"
            >
              {detail.allowed_next_statuses.map((st) => (
                <option key={st} value={st}>
                  {st.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block font-mono text-[10px] uppercase text-[#55645c] mb-1">
              Transition Note / Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={nextStatus === "rejected" || nextStatus === "cancelled"}
              placeholder="Optional audit note (required for reject/cancel)"
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs min-h-[38px]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50 min-h-[38px]"
          >
            {saving ? "Updating..." : "Apply Transition"}
          </button>
        </form>
      )}
    </section>
  );
}
