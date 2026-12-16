"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import type { InspectionDraftValues } from "@/types/inspections";

interface InspectionReviewProps {
  draft: InspectionDraftValues;
  hasTreeId: boolean;
  discrepancyNeedsReason: boolean;
  readOnly: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  submittedFieldInspectionId?: string | null;
  onDeclarationChange: (confirmed: boolean) => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
}

export function InspectionReview({
  draft,
  hasTreeId,
  discrepancyNeedsReason,
  readOnly,
  isSubmitting,
  submitError,
  submittedFieldInspectionId,
  onDeclarationChange,
  onSaveDraft,
  onSubmit,
}: InspectionReviewProps) {
  const missing: string[] = [];
  if (!hasTreeId) missing.push("Confirmed mapped tree");
  if (!draft.trunk_condition) missing.push("Trunk condition");
  if (!draft.root_zone_condition) missing.push("Root-zone condition");
  if (draft.canopy_dieback_pct == null) missing.push("Canopy dieback (%)");
  if (draft.lean_angle_deg == null) missing.push("Lean angle (°)");
  if (!draft.target_occupancy) missing.push("Surrounding target occupancy");
  if (!draft.inspection_notes || draft.inspection_notes.trim().length < 5) {
    missing.push("Detailed field observations (min 5 chars)");
  }
  if (discrepancyNeedsReason) {
    missing.push("GPS coordinate discrepancy explanation (>50m offset)");
  }

  const readyToSubmit = !readOnly && missing.length === 0 && Boolean(draft.declaration_confirmed);

  if (readOnly && submittedFieldInspectionId) {
    return (
      <section className="rounded-2xl border border-[#b8d4bc] bg-[#f1f6f1] p-5 space-y-3">
        <div className="flex items-start gap-2.5 text-[#143d2c]">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold">Inspection Submitted — Risk Assessment Available</h2>
            <p className="mt-1 text-xs text-[#2b3b34]">
              Verified observations and evidence have been saved cleanly to PostgreSQL and transferred
              for structural risk calculation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <Link
            href={`/app/risk-assessments?inspectionId=${submittedFieldInspectionId}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039]"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Continue to Risk Assessment
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">8. Pre-Submission Check & Sign-Off</h2>
        <p className="text-xs text-[#55645c]">
          Review required inputs before committing the official immutable inspection record.
        </p>
      </div>

      {missing.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            Required items missing before submission:
          </div>
          <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-amber-800">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-xl border border-[#b8d4bc] bg-[#f1f6f1] px-3.5 py-2.5 text-xs font-medium text-[#143d2c] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          All required field observations are recorded and ready for Risk Assessment handoff.
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-[#1d2924] cursor-pointer">
        <input
          type="checkbox"
          checked={Boolean(draft.declaration_confirmed)}
          onChange={(e) => onDeclarationChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
        />
        <span>
          I confirm these observations reflect direct on-site inspection of the mapped tree and
          acknowledge that final submission locks this field record for Page 7 risk assessment.
        </span>
      </label>

      {submitError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#e8ede7]">
        <button
          type="button"
          onClick={onSaveDraft}
          className="rounded-lg border border-[#dce3dc] bg-white px-4 py-2.5 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[42px]"
        >
          Save Draft
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={!readyToSubmit || isSubmitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-45 min-h-[42px]"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          {isSubmitting ? "Submitting Verified Record..." : "Submit Final Field Inspection"}
        </button>
      </div>
    </section>
  );
}
