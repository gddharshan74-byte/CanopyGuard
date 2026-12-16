"use client";

import React from "react";
import type { InspectionDraftValues, ObservationFlag } from "@/types/inspections";

interface RootAssessmentProps {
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

export function RootAssessment({ draft, readOnly, onChange }: RootAssessmentProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          Section 4 · Root Zone & Surrounding Target Exposure
        </h2>
        <p className="text-xs text-[#55645c]">
          Inspect root plate stability, pavement constriction, excavation/waterlogging, and nearby
          pedestrian/roadside targets.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="root-zone-condition"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Root Zone Condition *
          </label>
          <select
            id="root-zone-condition"
            disabled={readOnly}
            value={draft.root_zone_condition ?? ""}
            onChange={(e) =>
              onChange({
                root_zone_condition: e.target.value as InspectionDraftValues["root_zone_condition"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Select root-zone condition...</option>
            <option value="stable">Stable open soil / tree pit</option>
            <option value="compacted_or_paved">Compacted soil or concrete/asphalt paving</option>
            <option value="girdled_or_damaged">Severed / excavated / girdled roots</option>
            <option value="heaving_or_exposed">Root plate heaving or exposed structural roots</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="target-occupancy"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Surrounding Target Occupancy *
          </label>
          <select
            id="target-occupancy"
            disabled={readOnly}
            value={draft.target_occupancy ?? ""}
            onChange={(e) =>
              onChange({
                target_occupancy: e.target.value as InspectionDraftValues["target_occupancy"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="">Select target classification...</option>
            <option value="low">Low (minimal footfall / open verge)</option>
            <option value="moderate">Moderate (residential street / secondary footpath)</option>
            <option value="high">High (busy junction, bus stop, school, or residences)</option>
            <option value="critical_corridor">Critical corridor (arterial road / power line / hospital)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 border-t border-[#e8ede7] pt-3.5 text-xs">
        {(
          [
            ["exposed_roots", "Exposed Structural Roots"],
            ["construction_root_damage", "Construction / Trenching Damage"],
            ["waterlogging_observed", "Waterlogging at Root Pit"],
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

      <label className="inline-flex items-center gap-2 text-sm text-[#1d2924] cursor-pointer">
        <input
          type="checkbox"
          disabled={readOnly}
          checked={Boolean(draft.soil_erosion_or_ponding)}
          onChange={(e) => onChange({ soil_erosion_or_ponding: e.target.checked })}
          className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
        />
        Soil erosion or impervious paving obstruction observed around trunk flare
      </label>
    </section>
  );
}
