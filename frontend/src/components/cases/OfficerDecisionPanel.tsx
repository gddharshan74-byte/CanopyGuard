"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import type { CaseDetail } from "@/types/cases";

interface OfficerDecisionPanelProps {
  detail: CaseDetail;
  canCoordinate: boolean;
  onRecordDecision: (payload: {
    decision_outcome: string;
    approved_intervention?: string;
    reasoning: string;
    responsible_team?: string;
    create_work_order: boolean;
    work_order_title?: string;
    work_order_instructions?: string;
  }) => Promise<void>;
}

export function OfficerDecisionPanel({
  detail,
  canCoordinate,
  onRecordDecision,
}: OfficerDecisionPanelProps) {
  const [outcome, setOutcome] = useState(detail.decision_outcome || "approve_intervention");
  const [intervention, setIntervention] = useState(detail.approved_intervention || "crown_pruning");
  const [team, setTeam] = useState(detail.responsible_team || "BBMP Arborist Crew");
  const [reasoning, setReasoning] = useState("");
  const [createWo, setCreateWo] = useState(Boolean(detail.tree_id));
  const [saving, setSaving] = useState(false);

  const outId = useId();
  const intId = useId();
  const teamId = useId();
  const rsnId = useId();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onRecordDecision({
        decision_outcome: outcome,
        approved_intervention: outcome === "approve_intervention" ? intervention : undefined,
        reasoning,
        responsible_team: team || undefined,
        create_work_order: outcome === "approve_intervention" && createWo,
      });
      setReasoning("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#0e2219]">
        Officer Decision &amp; Maintenance Handoff
      </h2>

      {detail.decision_outcome && (
        <div className="rounded-xl border border-[#2e6f40]/30 bg-[#f6f7f2] p-3 text-xs space-y-1">
          <p className="font-semibold text-[#0e2219] capitalize">
            Recorded Decision: {detail.decision_outcome.replaceAll("_", " ")}
          </p>
          {detail.approved_intervention && (
            <p className="text-[#1d2924]">
              Intervention: {detail.approved_intervention.replaceAll("_", " ")}
            </p>
          )}
          {detail.decision_reasoning && (
            <p className="text-[#55645c]">{detail.decision_reasoning}</p>
          )}
        </div>
      )}

      {detail.work_orders.length > 0 && (
        <ul className="space-y-2 text-xs">
          {detail.work_orders.map((wo) => (
            <li
              key={wo.id}
              className="flex items-center justify-between rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2"
            >
              <span>
                {wo.title} ({wo.status})
              </span>
              <Link href={`/app/work-orders/${wo.id}`} className="font-semibold text-[#2e6f40] hover:underline">
                Work Order →
              </Link>
            </li>
          ))}
        </ul>
      )}

      {canCoordinate && (
        <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-[#dce3dc]">
          <div>
            <label htmlFor={outId} className="block text-xs font-medium mb-1">
              Decision Outcome
            </label>
            <select
              id={outId}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
            >
              <option value="approve_intervention">Approve Maintenance Intervention</option>
              <option value="monitor_only">Monitor / Periodic Observation</option>
              <option value="further_review">Return for Further Review</option>
              <option value="no_action_required">No Action Required (Close)</option>
              <option value="reject">Reject Report</option>
            </select>
          </div>

          {outcome === "approve_intervention" && (
            <>
              <div>
                <label htmlFor={intId} className="block text-xs font-medium mb-1">
                  Approved Intervention
                </label>
                <select
                  id={intId}
                  value={intervention}
                  onChange={(e) => setIntervention(e.target.value)}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
                >
                  <option value="crown_pruning">Crown Pruning / Weight Reduction</option>
                  <option value="root_zone_remediation">Root-Zone De-paving / Remediation</option>
                  <option value="cabling_bracing">Structural Cabling / Bracing</option>
                  <option value="pest_treatment">Targeted Pest / Disease Care</option>
                  <option value="specialist_arborist_review">Specialist Arborist Review</option>
                </select>
              </div>
              <div>
                <label htmlFor={teamId} className="block text-xs font-medium mb-1">
                  Responsible Team / Authority
                </label>
                <input
                  id={teamId}
                  type="text"
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={createWo}
                  disabled={!detail.tree_id}
                  onChange={(e) => setCreateWo(e.target.checked)}
                  className="h-4 w-4 accent-[#2e6f40]"
                />
                Create linked Work Order{!detail.tree_id ? " (link tree first)" : ""}
              </label>
            </>
          )}

          <div>
            <label htmlFor={rsnId} className="block text-xs font-medium mb-1">
              Decision Reasoning
            </label>
            <textarea
              id={rsnId}
              required
              minLength={5}
              rows={2}
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              placeholder="Document professional rationale and safety instructions..."
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#2e6f40] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50"
          >
            {saving ? "Recording..." : "Record Officer Decision"}
          </button>
        </form>
      )}
    </section>
  );
}
