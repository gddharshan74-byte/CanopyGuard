"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, FileText, PlayCircle, ShieldCheck } from "lucide-react";
import type { InspectionDetailRecord } from "@/types/inspections";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface InspectionHeaderProps {
  record: InspectionDetailRecord;
  isAccepting: boolean;
  isStarting: boolean;
  onAccept: () => void;
  onStartInspection: () => void;
}

export function InspectionHeader({
  record,
  isAccepting,
  isStarting,
  onAccept,
  onStartInspection,
}: InspectionHeaderProps) {
  const refLabel = record.task_reference ?? `FI-${record.id.slice(0, 8).toUpperCase()}`;
  const isCompleted = [
    "submitted",
    "awaiting_risk_assessment",
    "assessment_completed",
  ].includes(record.status);

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/inspections"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143d2c] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Field Inspection Queue
        </Link>

        <span className="rounded-full border border-[#b8d4bc] bg-[#eaf3eb] px-3 py-1 text-xs font-semibold capitalize text-[#143d2c]">
          {record.status.replaceAll("_", " ")}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
            INSPECTION WORKSPACE · {refLabel}
          </p>
          <h1 className="mt-1.5 font-serif-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#0e2219]">
            {record.tree?.external_tree_id
              ? `Tree ${record.tree.external_tree_id}`
              : "Unmatched Tree Inspection"}
            {record.tree?.species_common ? ` — ${record.tree.species_common}` : ""}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#55645c]">
            {record.inspection_type && (
              <span className="capitalize">
                Type: <strong className="text-[#1d2924]">{record.inspection_type.replaceAll("_", " ")}</strong>
              </span>
            )}
            {record.jurisdiction && (
              <span>
                Jurisdiction: <strong className="text-[#1d2924]">{record.jurisdiction}</strong>
              </span>
            )}
            {record.due_at && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Due {formatUtcDate(record.due_at)}
              </span>
            )}
            {record.inspector_name && (
              <span>
                Inspector: <strong className="text-[#1d2924]">{record.inspector_name}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {record.report_id && (
            <Link
              href={`/app/reports/${record.report_id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[40px]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Case {record.case_reference ?? "Detail"}
            </Link>
          )}

          {record.status === "assigned" && record.record_type === "inspection_task" && (
            <button
              type="button"
              onClick={onAccept}
              disabled={isAccepting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#143d2c] bg-white px-4 py-2 text-xs font-semibold text-[#143d2c] hover:bg-[#f1f6f1] disabled:opacity-50 min-h-[40px]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isAccepting ? "Accepting..." : "Accept Assignment"}
            </button>
          )}

          {["assigned", "accepted", "scheduled", "returned"].includes(record.status) &&
            record.record_type === "inspection_task" && (
              <button
                type="button"
                onClick={onStartInspection}
                disabled={isStarting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-50 min-h-[40px]"
              >
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {isStarting ? "Checking in..." : "Start Inspection"}
              </button>
            )}

          {isCompleted && record.field_inspection_id && (
            <Link
              href={`/app/risk-assessments?inspectionId=${record.field_inspection_id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] min-h-[40px]"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Continue to Risk Assessment
            </Link>
          )}
        </div>
      </div>

      {record.instructions && (
        <div className="mt-4 rounded-xl border border-[#e2e8e0] bg-[#f8faf7] p-3.5 text-xs text-[#2b3b34]">
          <span className="font-semibold uppercase tracking-wider text-[10px] text-[#2e6f40]">
            Coordinator Assignment Instructions
          </span>
          <p className="mt-1 leading-relaxed">{record.instructions}</p>
        </div>
      )}
    </section>
  );
}
