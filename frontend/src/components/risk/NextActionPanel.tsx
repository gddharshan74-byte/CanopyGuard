"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Wrench } from "lucide-react";
import type { RiskAssessmentDetailResponse } from "@/types/risk";
import { riskService } from "@/services/riskService";

interface NextActionPanelProps {
  detail: RiskAssessmentDetailResponse;
  canDispatchWorkOrder: boolean;
}

export function NextActionPanel({ detail, canDispatchWorkOrder }: NextActionPanelProps) {
  const router = useRouter();
  const assessment = detail.assessment;
  const [title, setTitle] = useState(() =>
    assessment
      ? `Mitigation review (${assessment.risk_tier.replaceAll("_", " ").toUpperCase()})`
      : "Arborist follow-up maintenance review"
  );
  const [actionType, setActionType] = useState("crown_pruning");
  const [instructions, setInstructions] = useState(
    () => assessment?.recommended_action ?? ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!assessment || !detail.tree) return null;

  const isSevere = ["critical", "very_high", "high", "manual_classification_review"].includes(
    assessment.risk_tier
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!assessment || !detail.tree) return;
    setSubmitting(true);
    setError(null);
    try {
      const wo = await riskService.createWorkOrder({
        tree_id: detail.tree.id,
        report_id: detail.inspection.report_id,
        risk_assessment_id: assessment.risk_assessment_id,
        title: title.trim(),
        action_type: actionType,
        instructions: instructions.trim(),
      });
      router.push(`/app/work-orders/${wo.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create work order");
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex items-start gap-2.5">
        <div className="rounded-lg bg-[#eaf3eb] p-2 text-[#143d2c]">
          <Wrench className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#0e2219]">
            Suggested Next Action & Maintenance Dispatch
          </h2>
          <p className="text-xs text-[#55645c]">
            {assessment.recommended_action}.{" "}
            {isSevere
              ? "Elevated scores require specialist escalation and authorised human review—never automatic removal."
              : "Schedule corrective pruning or periodic monitoring as authorised."}
          </p>
        </div>
      </div>

      {canDispatchWorkOrder ? (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-[#e8ede7] pt-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wo-title"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
              >
                Work Order Title
              </label>
              <input
                id="wo-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs text-[#0e2219]"
              />
            </div>

            <div>
              <label
                htmlFor="wo-action-type"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
              >
                Authorised Intervention Type
              </label>
              <select
                id="wo-action-type"
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs text-[#0e2219]"
              >
                <option value="specialist_review">Specialist arborist assessment</option>
                <option value="crown_pruning">Deadwood / crown balancing pruning</option>
                <option value="cabling_bracing">Structural cabling or bracing</option>
                <option value="root_depaving">Root-zone remediation / decompaction</option>
                <option value="safety_cordon">Temporary pedestrian / traffic cordon</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="wo-instructions"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
            >
              Field Crew Instructions
            </label>
            <textarea
              id="wo-instructions"
              rows={2}
              required
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs text-[#0e2219]"
            />
          </div>

          {error && <p className="text-xs text-red-700">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-50"
            >
              {submitting ? "Creating Work Order..." : "Create Maintenance Work Order"}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-[#6b7b72] italic">
          Maintenance work order creation is restricted to Coordinators and Administrators after
          reviewing the assessment.
        </p>
      )}
    </section>
  );
}
