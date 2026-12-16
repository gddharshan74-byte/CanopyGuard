"use client";

import React from "react";
import Link from "next/link";
import { SearchCheck, ShieldAlert } from "lucide-react";
import type { TreeInspectionsResponse } from "@/types/trees";
import {
  SectionEmptyState,
  SectionRestrictedState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";

export function TreeInspections({
  treeId,
  data,
  canInspect,
}: {
  treeId: string;
  data?: TreeInspectionsResponse;
  canInspect: boolean;
}) {
  const items = data?.items ?? [];
  const assessments = items.filter((i) => i.risk_assessment !== null);

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SearchCheck className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Field Inspections &amp; Structural Risk History ({data?.total_count ?? 0})
          </h2>
        </div>

        {canInspect && (
          <Link
            href={`/app/inspections?treeId=${encodeURIComponent(treeId)}`}
            className="rounded-lg bg-[#2e6f40] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174b39]"
          >
            + Record Inspection
          </Link>
        )}
      </div>

      {data?.restricted ? (
        <SectionRestrictedState
          reason={
            data.restriction_reason ||
            "Detailed inspection notes and structural risk assessments require Inspector, Coordinator, Researcher, or Admin access."
          }
        />
      ) : items.length === 0 ? (
        <div className="space-y-3">
          <SectionEmptyState
            title="No field inspections recorded yet"
            description="Professional arboricultural inspections and Bengaluru Urban Forest Manual structural risk assessments will appear here once conducted."
          />
          <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] px-4 py-3 text-xs text-[#1d2924] flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#55645c]" aria-hidden="true" />
            <span>No professional structural risk assessment has been recorded.</span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((insp) => (
            <article
              key={insp.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#0e2219]">
                    Field Inspection · {formatUtcDate(insp.inspected_at)}
                  </span>
                  <span className="ml-2 text-[#55645c]">
                    Inspector: {insp.inspector_name || insp.inspector_role || "Authorised arborist"}
                  </span>
                </div>
                <Link
                  href={`/app/inspections/${insp.id}`}
                  className="font-semibold text-[#2e6f40] hover:underline"
                >
                  Open Inspection →
                </Link>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className="rounded bg-white p-2 border border-[#dce3dc]/70">
                  <dt className="text-[10px] text-[#55645c]">Trunk</dt>
                  <dd className="font-medium capitalize">{insp.trunk_condition.replaceAll("_", " ")}</dd>
                </div>
                <div className="rounded bg-white p-2 border border-[#dce3dc]/70">
                  <dt className="text-[10px] text-[#55645c]">Root Zone</dt>
                  <dd className="font-medium capitalize">{insp.root_zone_condition.replaceAll("_", " ")}</dd>
                </div>
                <div className="rounded bg-white p-2 border border-[#dce3dc]/70">
                  <dt className="text-[10px] text-[#55645c]">Canopy Dieback</dt>
                  <dd className="font-medium tabular-nums">{insp.canopy_dieback_pct}%</dd>
                </div>
                <div className="rounded bg-white p-2 border border-[#dce3dc]/70">
                  <dt className="text-[10px] text-[#55645c]">Lean Angle</dt>
                  <dd className="font-medium tabular-nums">{insp.lean_angle_deg}°</dd>
                </div>
                <div className="rounded bg-white p-2 border border-[#dce3dc]/70">
                  <dt className="text-[10px] text-[#55645c]">Target</dt>
                  <dd className="font-medium capitalize">{insp.target_occupancy.replaceAll("_", " ")}</dd>
                </div>
              </dl>

              <p className="text-xs text-[#1d2924]">{insp.inspection_notes}</p>

              {insp.risk_assessment ? (
                <div className="rounded-lg border border-[#2e6f40]/25 bg-white p-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
                      {insp.risk_assessment.methodology_version}
                    </span>
                    <span className="rounded px-2 py-0.5 font-mono text-[11px] font-semibold uppercase bg-[#b7791f]/15 text-[#8a5812]">
                      {insp.risk_assessment.risk_tier} · Score {insp.risk_assessment.composite_risk_score}
                    </span>
                  </div>
                  <p className="text-[#1d2924]">
                    <strong>Recommended action:</strong> {insp.risk_assessment.recommended_action}
                  </p>
                  <p className="text-[11px] text-[#55645c]">
                    Inputs: Likelihood {insp.risk_assessment.failure_likelihood_score}/5 · Severity{" "}
                    {insp.risk_assessment.impact_severity_score}/5 · Target{" "}
                    {insp.risk_assessment.target_rating_score}/5 · Sign-off:{" "}
                    {insp.risk_assessment.assessor_name || insp.risk_assessment.assessor_role || "Inspector"}{" "}
                    ({formatUtcDate(insp.risk_assessment.created_at)})
                  </p>
                  <Link
                    href={`/app/risk/${insp.id}`}
                    className="inline-block font-semibold text-[#2e6f40] hover:underline"
                  >
                    View Calculation Trace →
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-[#55645c] italic">
                  No professional structural risk assessment has been recorded for this inspection.
                </p>
              )}
            </article>
          ))}

          {assessments.length === 0 && (
            <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] px-4 py-3 text-xs text-[#1d2924]">
              No professional structural risk assessment has been recorded.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
