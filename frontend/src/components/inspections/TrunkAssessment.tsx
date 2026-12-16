"use client";

import React from "react";
import type { InspectionDraftValues, ObservationFlag } from "@/types/inspections";

interface TrunkAssessmentProps {
  draft: InspectionDraftValues;
  readOnly: boolean;
  onChange: (patch: Partial<InspectionDraftValues>) => void;
}

const FLAG_OPTIONS: Array<{ value: ObservationFlag; label: string }> = [
  { value: "not_observed", label: "Not observed" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unable_to_determine", label: "Unable to determine" },
];

export function TrunkAssessment({ draft, readOnly, onChange }: TrunkAssessmentProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          Section 2 · Trunk & Structural Condition
        </h2>
        <p className="text-xs text-[#55645c]">
          Record physical trunk integrity, bark state, cavities/fungal signs, and measured lean.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="trunk-condition"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Trunk Structural Condition *
          </label>
          <select
            id="trunk-condition"
            disabled={readOnly}
            value={draft.trunk_condition ?? ""}
            onChange={(e) =>
              onChange({
                trunk_condition: e.target.value as InspectionDraftValues["trunk_condition"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Select condition...</option>
            <option value="sound">Sound (no structural defects observed)</option>
            <option value="minor_cavity">Minor cavity or old pruning wound</option>
            <option value="crack_or_decay">Active crack, fissure, or decay</option>
            <option value="severe_structural_defect">Severe structural defect / split</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="bark-condition"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Bark Condition
          </label>
          <select
            id="bark-condition"
            disabled={readOnly}
            value={draft.bark_condition ?? ""}
            onChange={(e) =>
              onChange({
                bark_condition: (e.target.value || undefined) as InspectionDraftValues["bark_condition"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Not specified</option>
            <option value="intact">Intact</option>
            <option value="peeling">Peeling / sloughing</option>
            <option value="girdled">Girdled / wire constriction</option>
            <option value="mechanical_damage">Vehicle or construction damage</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lean-angle"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Lean Angle (° from vertical) *
          </label>
          <input
            id="lean-angle"
            type="number"
            min={0}
            max={90}
            step="0.5"
            disabled={readOnly}
            value={draft.lean_angle_deg ?? ""}
            onChange={(e) =>
              onChange({
                lean_angle_deg: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            placeholder="0.0"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219] tabular-nums"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 border-t border-[#e8ede7] pt-3.5 text-xs">
        {(
          [
            ["trunk_cracks", "Cracks / Fissures"],
            ["trunk_cavities", "Cavities"],
            ["trunk_fungal_growth", "Fungal Conks / Growth"],
            ["trunk_decay", "Signs of Decay"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="block text-[11px] font-medium text-[#55645c]">{label}</label>
            <select
              disabled={readOnly}
              value={draft[key] ?? "not_observed"}
              onChange={(e) => onChange({ [key]: e.target.value as ObservationFlag })}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs text-[#0e2219]"
            >
              {FLAG_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </section>
  );
}
