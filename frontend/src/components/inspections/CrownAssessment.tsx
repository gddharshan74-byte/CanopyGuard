"use client";

import React from "react";
import type { InspectionDraftValues, ObservationFlag } from "@/types/inspections";

interface CrownAssessmentProps {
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

export function CrownAssessment({ draft, readOnly, onChange }: CrownAssessmentProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          Section 3 · Crown & Branches Condition
        </h2>
        <p className="text-xs text-[#55645c]">
          Separate biological crown dieback and pest observations from structural failure triggers.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="canopy-dieback"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Observed Canopy Dieback (%) *
          </label>
          <input
            id="canopy-dieback"
            type="number"
            min={0}
            max={100}
            step="1"
            disabled={readOnly}
            value={draft.canopy_dieback_pct ?? ""}
            onChange={(e) =>
              onChange({
                canopy_dieback_pct: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            placeholder="0 - 100"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="crown-density"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Crown Foliage Density
          </label>
          <select
            id="crown-density"
            disabled={readOnly}
            value={draft.crown_density ?? ""}
            onChange={(e) =>
              onChange({
                crown_density: (e.target.value || undefined) as InspectionDraftValues["crown_density"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Not specified</option>
            <option value="dense">Dense foliage</option>
            <option value="moderate">Moderate foliage</option>
            <option value="sparse">Sparse foliage</option>
            <option value="severely_thinned">Severely thinned / defoliated</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Dead Branches Present
          </label>
          <select
            disabled={readOnly}
            value={draft.dead_branches ?? "not_observed"}
            onChange={(e) => onChange({ dead_branches: e.target.value as ObservationFlag })}
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            {FLAG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Broken / Hanging Limbs
          </label>
          <select
            disabled={readOnly}
            value={draft.broken_branches ?? "not_observed"}
            onChange={(e) => onChange({ broken_branches: e.target.value as ObservationFlag })}
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            {FLAG_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-6 pt-1">
        <label className="inline-flex items-center gap-2 text-sm text-[#1d2924] cursor-pointer">
          <input
            type="checkbox"
            disabled={readOnly}
            checked={Boolean(draft.pest_or_disease_signs)}
            onChange={(e) => onChange({ pest_or_disease_signs: e.target.checked })}
            className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
          />
          Visible pest, borer, or fungal disease signs
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#1d2924] cursor-pointer">
          <input
            type="checkbox"
            disabled={readOnly}
            checked={Boolean(draft.crown_asymmetry)}
            onChange={(e) => onChange({ crown_asymmetry: e.target.checked })}
            className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
          />
          Uneven canopy / excessive branch lean
        </label>
      </div>
    </section>
  );
}
