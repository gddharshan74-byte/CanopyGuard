"use client";

import React from "react";
import type { InspectionDraftValues, ObservationFlag } from "@/types/inspections";

interface EnvironmentAssessmentProps {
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

export function EnvironmentAssessment({ draft, readOnly, onChange }: EnvironmentAssessmentProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          Section 5 & 6 · Tree Stability & Surrounding Environment
        </h2>
        <p className="text-xs text-[#55645c]">
          Record potentially failing tree parts and nearby urban infrastructure stressors to support
          documented structural assessment on Page 7.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Primary Potentially Failing Part
          </label>
          <select
            disabled={readOnly}
            value={draft.potentially_failing_parts ?? "none_observed"}
            onChange={(e) =>
              onChange({
                potentially_failing_parts: e.target.value as InspectionDraftValues["potentially_failing_parts"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs text-[#0e2219]"
          >
            <option value="none_observed">None observed</option>
            <option value="small_branches">Small branches</option>
            <option value="large_limbs">Large scaffold limbs</option>
            <option value="trunk">Main trunk</option>
            <option value="root_plate">Root plate / basal failure zone</option>
          </select>
        </div>

        {(
          [
            ["root_plate_movement", "Visible Root-Plate Movement"],
            ["road_proximity", "Adjacent Roadway / Carriageway"],
            ["pedestrian_area", "Busy Footpath / School / Transit Stop"],
            ["overhead_infrastructure", "Overhead Power / Utility Lines"],
            ["nearby_construction", "Active Excavation / Construction"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
              {label}
            </label>
            <select
              disabled={readOnly}
              value={draft[key] ?? "not_observed"}
              onChange={(e) => onChange({ [key]: e.target.value as ObservationFlag })}
              className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs text-[#0e2219]"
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
