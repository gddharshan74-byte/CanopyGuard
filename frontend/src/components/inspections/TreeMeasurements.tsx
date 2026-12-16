"use client";

import React from "react";
import type { InspectionDraftValues } from "@/types/inspections";

interface TreeMeasurementsProps {
  draft: InspectionDraftValues;
  readOnly: boolean;
  onChange: (patch: Partial<InspectionDraftValues>) => void;
}

export function TreeMeasurements({ draft, readOnly, onChange }: TreeMeasurementsProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#0e2219]">
          5. Independent Biometric Measurements (Optional)
        </h2>
        <p className="text-xs text-[#55645c]">
          Recorded only when measured in the field. Saved as a new verified observation timeline
          entry without mutating original census history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="obs-height"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Observed Height (m)
          </label>
          <input
            id="obs-height"
            type="number"
            min={0.5}
            max={80}
            step="0.1"
            disabled={readOnly}
            value={draft.height_m ?? ""}
            onChange={(e) =>
              onChange({ height_m: e.target.value === "" ? null : Number(e.target.value) })
            }
            placeholder="e.g., 14.5"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="obs-girth"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Girth at Breast Height (cm)
          </label>
          <input
            id="obs-girth"
            type="number"
            min={1}
            max={1200}
            step="0.5"
            disabled={readOnly}
            value={draft.girth_cm ?? ""}
            onChange={(e) =>
              onChange({ girth_cm: e.target.value === "" ? null : Number(e.target.value) })
            }
            placeholder="e.g., 185"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="obs-canopy"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Canopy Spread Diameter (m)
          </label>
          <input
            id="obs-canopy"
            type="number"
            min={0.5}
            max={60}
            step="0.1"
            disabled={readOnly}
            value={draft.canopy_diameter_m ?? ""}
            onChange={(e) =>
              onChange({
                canopy_diameter_m: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            placeholder="e.g., 11.2"
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="obs-method"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
          >
            Measurement Method
          </label>
          <select
            id="obs-method"
            disabled={readOnly}
            value={draft.measurement_method ?? "not_measured"}
            onChange={(e) =>
              onChange({
                measurement_method: e.target.value as InspectionDraftValues["measurement_method"],
              })
            }
            className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2.5 text-sm text-[#0e2219]"
          >
            <option value="not_measured">Not measured on-site</option>
            <option value="clinometer_tape">Clinometer & DBH tape</option>
            <option value="laser_rangefinder">Laser rangefinder</option>
            <option value="visual_estimate">Field visual estimate</option>
          </select>
        </div>
      </div>
    </section>
  );
}
