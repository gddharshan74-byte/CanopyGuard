"use client";

import React from "react";
import type { InspectionDraftValues } from "@/types/inspections";

interface InspectionNotesProps {
  draft: InspectionDraftValues;
  readOnly: boolean;
  onChange: (patch: Partial<InspectionDraftValues>) => void;
}

export function InspectionNotes({ draft, readOnly, onChange }: InspectionNotesProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          7. Field Notes & Professional Recommendation
        </h2>
        <p className="text-xs text-[#55645c]">
          Document objective field observations cleanly. Do not infer structural risk tiers from
          satellite indices.
        </p>
      </div>

      <div>
        <label
          htmlFor="inspection-notes"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
        >
          Detailed Field Observations *
        </label>
        <textarea
          id="inspection-notes"
          rows={4}
          disabled={readOnly}
          value={draft.inspection_notes ?? ""}
          onChange={(e) => onChange({ inspection_notes: e.target.value })}
          placeholder="Record exact dimensions of defects, soil/paving constraints, clearance issues, or fruiting bodies observed..."
          className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inspection-limitations"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Inspection Limitations (if any)
          </label>
          <input
            id="inspection-limitations"
            type="text"
            disabled={readOnly}
            value={draft.inspection_limitations ?? ""}
            onChange={(e) => onChange({ inspection_limitations: e.target.value })}
            placeholder="e.g., Upper crown partially obscured by overhead canopy / boundary wall"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          />
        </div>

        <div>
          <label
            htmlFor="recommended-follow-up"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Recommended Follow-Up Action
          </label>
          <select
            id="recommended-follow-up"
            disabled={readOnly}
            value={draft.recommended_follow_up ?? ""}
            onChange={(e) => onChange({ recommended_follow_up: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Select recommendation (optional)</option>
            <option value="routine_monitoring">Routine seasonal monitoring</option>
            <option value="structural_risk_assessment">Escalate to formal structural risk assessment</option>
            <option value="crown_thinning_pruning">Deadwood removal / corrective pruning review</option>
            <option value="root_zone_decompaction">Soil pit remediation / decompaction</option>
            <option value="urgent_cordon_specialist">Urgent arborist specialist review</option>
          </select>
        </div>
      </div>
    </section>
  );
}
