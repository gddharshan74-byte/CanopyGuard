"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, MapPin, Trees } from "lucide-react";
import type { InspectionDraftValues, InspectionTreeSnapshot } from "@/types/inspections";

interface TreeIdentityCardProps {
  tree?: InspectionTreeSnapshot | null;
  draft?: InspectionDraftValues;
  readOnly?: boolean;
  onChange?: (patch: Partial<InspectionDraftValues>) => void;
}

export function TreeIdentityCard({ tree, draft, readOnly, onChange }: TreeIdentityCardProps) {
  if (!tree) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
        <p className="font-semibold">No mapped census tree linked yet</p>
        <p className="mt-1 text-amber-800">
          Confirm or link a mapped tree in Case Management before submitting final structural
          observations.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-lg bg-[#eaf3eb] p-2 text-[#143d2c]">
            <Trees className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2e6f40]">
              Section 1 · Tree Identification & Census Baseline
            </p>
            <h2 className="text-base font-semibold text-[#0e2219]">
              {tree.external_tree_id ?? tree.id.slice(0, 8)} ·{" "}
              {tree.species_common ?? "Species unknown"}
            </h2>
            <p className="text-xs text-[#55645c]">
              {tree.species_scientific ? (
                <span className="italic mr-2">{tree.species_scientific}</span>
              ) : null}
              <span className="font-mono text-[11px]">UUID: {tree.id}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/trees/${tree.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
          >
            Tree Profile
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href={`/explore?treeId=${tree.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            GIS Map
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-[#e8ede7] pt-3.5 text-xs">
        <div>
          <dt className="text-[#55645c]">Locality / Ward</dt>
          <dd className="mt-0.5 font-medium text-[#0e2219]">
            {tree.ward_name ?? tree.locality ?? "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Coordinates</dt>
          <dd className="mt-0.5 font-mono text-[11px] font-medium text-[#0e2219] tabular-nums">
            {tree.latitude.toFixed(5)}, {tree.longitude.toFixed(5)}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Census Height</dt>
          <dd className="mt-0.5 font-medium text-[#0e2219] tabular-nums">
            {tree.height_m != null ? `${tree.height_m} m` : "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Census Girth</dt>
          <dd className="mt-0.5 font-medium text-[#0e2219] tabular-nums">
            {tree.girth_cm != null ? `${tree.girth_cm} cm` : "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Recorded Health</dt>
          <dd className="mt-0.5 font-medium text-[#0e2219]">
            {tree.health_status ?? "Not recorded"}
          </dd>
        </div>
      </dl>

      {onChange && draft && (
        <div className="grid gap-3 sm:grid-cols-2 border-t border-[#e8ede7] pt-3.5 items-center">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1d2924] cursor-pointer">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={draft.tree_identity_confirmed ?? true}
              onChange={(e) => onChange({ tree_identity_confirmed: e.target.checked })}
              className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
            />
            Inspected physical tree matches this mapped census identity
          </label>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="species-id-status" className="font-semibold text-[#55645c] shrink-0">
              Species Verification:
            </label>
            <select
              id="species-id-status"
              disabled={readOnly}
              value={draft.species_verification_status ?? "confirmed"}
              onChange={(e) =>
                onChange({
                  species_verification_status: e.target.value as InspectionDraftValues["species_verification_status"],
                })
              }
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-1.5 text-xs text-[#0e2219]"
            >
              <option value="confirmed">Species confirmed on-site</option>
              <option value="needs_botanist_review">Needs botanist verification</option>
              <option value="unable_to_determine">Unable to determine in field</option>
            </select>
          </div>
        </div>
      )}

      <p className="text-[11px] text-[#6b7b72]">
        Field measurements submitted here are stored as an independent observation and never
        overwrite original municipal census attributes.
      </p>
    </section>
  );
}
