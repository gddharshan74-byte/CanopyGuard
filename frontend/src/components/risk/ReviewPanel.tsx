"use client";

import React, { useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import type { RiskAssessmentDetailResponse } from "@/types/risk";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface ReviewPanelProps {
  assessment: RiskAssessmentDetailResponse["assessment"];
  canReview: boolean;
  isSubmitting: boolean;
  reviewError: string | null;
  onSubmitReview: (payload: {
    decision: "approve" | "request_clarification" | "return_for_inspection";
    review_notes: string;
  }) => void;
}

export function ReviewPanel({
  assessment,
  canReview,
  isSubmitting,
  reviewError,
  onSubmitReview,
}: ReviewPanelProps) {
  const [decision, setDecision] = useState<
    "approve" | "request_clarification" | "return_for_inspection"
  >("approve");
  const [notes, setNotes] = useState("");

  if (!assessment) return null;

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0e2219]">
            Professional Review & Sign-Off
          </h2>
          <p className="text-xs text-[#55645c]">
            Authorised coordinators or administrators must review high-risk classifications prior to
            maintenance dispatch.
          </p>
        </div>
        <span className="rounded-full border border-[#dce3dc] bg-[#f8faf7] px-3 py-1 text-xs font-semibold capitalize text-[#1d2924]">
          Status: {assessment.review_status.replaceAll("_", " ")}
        </span>
      </div>

      {assessment.reviewed_at && (
        <div className="rounded-xl border border-[#b8d4bc] bg-[#f1f6f1] p-3.5 text-xs text-[#143d2c] space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reviewed by {assessment.reviewer_name ?? "Coordinator"} on{" "}
            {formatUtcDate(assessment.reviewed_at)}
          </div>
          {assessment.review_notes && <p className="text-[#2b3b34]">{assessment.review_notes}</p>}
        </div>
      )}

      {canReview ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitReview({ decision, review_notes: notes.trim() });
          }}
          className="space-y-3 border-t border-[#e8ede7] pt-3.5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="review-decision"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
              >
                Review Outcome
              </label>
              <select
                id="review-decision"
                value={decision}
                onChange={(e) =>
                  setDecision(
                    e.target.value as "approve" | "request_clarification" | "return_for_inspection"
                  )
                }
                className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs text-[#0e2219]"
              >
                <option value="approve">Approve Assessment Record</option>
                <option value="request_clarification">Request Assessor Clarification</option>
                <option value="return_for_inspection">Return for Further Field Inspection</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="review-notes"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
            >
              Review Rationale *
            </label>
            <textarea
              id="review-notes"
              required
              minLength={5}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document sign-off rationale, clarification request, or reinspection scope..."
              className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs text-[#0e2219]"
            />
          </div>

          {reviewError && <p className="text-xs text-red-700">{reviewError}</p>}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="submit"
              disabled={isSubmitting || notes.trim().length < 5}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-50"
            >
              {decision === "return_for_inspection" ? (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isSubmitting ? "Recording..." : "Record Review Decision"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-[#6b7b72] italic">
          Review approval and reinspection routing are restricted to Coordinators and Administrators.
        </p>
      )}
    </section>
  );
}
