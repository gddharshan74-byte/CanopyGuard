"use client";

import React from "react";
import Link from "next/link";
import { ClipboardCheck, ExternalLink, MapPin } from "lucide-react";
import type { RiskAssessmentDetailResponse } from "@/types/risk";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface InspectionSummaryProps {
  inspection: RiskAssessmentDetailResponse["inspection"];
  tree: RiskAssessmentDetailResponse["tree"];
}

export function InspectionSummary({ inspection, tree }: InspectionSummaryProps) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg bg-[#eaf3eb] p-2 text-[#143d2c]">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2e6f40]">
              Verified Field Inspection Source
            </p>
            <h2 className="text-base font-semibold text-[#0e2219]">
              {tree?.external_tree_id ?? "Mapped Tree"} ·{" "}
              {tree?.species_common ?? "Species Not Provided"}
            </h2>
            <p className="text-xs text-[#55645c]">
              Inspector: {inspection.inspector_name ?? "Not Provided"} · Submitted{" "}
              {formatUtcDate(inspection.inspected_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href={`/app/inspections/${inspection.task_id ?? inspection.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
          >
            Field Inspection
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          {tree && (
            <>
              <Link
                href={`/trees/${tree.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
              >
                Tree Profile
              </Link>
              <Link
                href={`/explore?treeId=${tree.id}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Map
              </Link>
            </>
          )}
          {inspection.report_id && (
            <Link
              href={`/app/reports/${inspection.report_id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
            >
              Case {inspection.case_reference ?? "Detail"}
            </Link>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 border-t border-[#e8ede7] pt-3.5 text-xs">
        <div>
          <dt className="text-[#55645c]">Trunk Condition</dt>
          <dd className="mt-0.5 font-semibold capitalize text-[#0e2219]">
            {inspection.trunk_condition?.replaceAll("_", " ") || "Not Provided"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Root Zone</dt>
          <dd className="mt-0.5 font-semibold capitalize text-[#0e2219]">
            {inspection.root_zone_condition?.replaceAll("_", " ") || "Not Provided"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Canopy Dieback</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
            {inspection.canopy_dieback_pct != null ? `${inspection.canopy_dieback_pct}%` : "Not Provided"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Lean Angle</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
            {inspection.lean_angle_deg != null ? `${inspection.lean_angle_deg}°` : "Not Provided"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Pest / Disease</dt>
          <dd className="mt-0.5 font-semibold text-[#0e2219]">
            {inspection.pest_or_disease_signs ? "Signs Observed" : "None Recorded"}
          </dd>
        </div>
        <div>
          <dt className="text-[#55645c]">Target Occupancy</dt>
          <dd className="mt-0.5 font-semibold capitalize text-[#0e2219]">
            {inspection.target_occupancy?.replaceAll("_", " ") || "Not Provided"}
          </dd>
        </div>
      </dl>

      <div className="rounded-xl border border-[#e8ede7] bg-[#f8faf7] p-3.5 text-xs text-[#2b3b34]">
        <p className="font-semibold uppercase tracking-wider text-[10px] text-[#55645c]">
          Recorded Field Notes
        </p>
        <p className="mt-1 leading-relaxed">{inspection.inspection_notes || "Not Provided"}</p>
      </div>

      {inspection.evidence_items.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
            Field Evidence Photographs ({inspection.evidence_items.length})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {inspection.evidence_items.map((ev) => (
              <figure key={ev.id} className="rounded-lg border border-[#dce3dc] overflow-hidden bg-[#f8faf7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ev.url}
                  alt={ev.caption || ev.category}
                  loading="lazy"
                  className="h-24 w-full object-cover"
                />
                <figcaption className="px-2 py-1 text-[10px] text-[#55645c] truncate capitalize">
                  {ev.category.replaceAll("_", " ")} {ev.caption ? `· ${ev.caption}` : ""}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
