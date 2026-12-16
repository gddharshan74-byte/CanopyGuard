"use client";

import React from "react";
import type { TreeDetail, TreeObservation } from "@/types/trees";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface TreeIdentityPanelProps {
  tree: TreeDetail;
  observations: TreeObservation[];
}

export function TreeIdentityPanel({ tree, observations }: TreeIdentityPanelProps) {
  const latestFieldObs = observations.find(
    (o) => o.source_type === "Field observed" && o.verification_status === "verified"
  );
  const latestCitizenObs = observations.find(
    (o) => o.source_type === "Citizen submitted"
  );

  // Only show attributes that are actually populated in source records or verified observations
  const officialAttributes: Array<{ label: string; value: string }> = [
    { label: "Internal UUID", value: tree.id },
    { label: "Official Tree ID", value: tree.external_tree_id || "Not assigned in source" },
    { label: "Source Authority", value: tree.source_authority || "CanopyGuard Registry" },
  ];
  if (tree.height_m !== null) {
    officialAttributes.push({ label: "Census Height", value: `${tree.height_m} m` });
  }
  if (tree.girth_cm !== null) {
    officialAttributes.push({ label: "Census Girth (GBH)", value: `${tree.girth_cm} cm` });
  }
  if (tree.canopy_diameter_m !== null) {
    officialAttributes.push({
      label: "Census Crown Diameter",
      value: `${tree.canopy_diameter_m} m`,
    });
  }
  if (tree.health_status) {
    officialAttributes.push({ label: "Census Recorded Health", value: tree.health_status });
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
          Provenance-Separated Attributes
        </p>
        <h2 className="text-lg font-semibold text-[#0e2219]">
          Tree Identity &amp; Physical Overview
        </h2>
        <p className="mt-0.5 text-xs text-[#55645c]">
          Original census attributes remain immutable; subsequent field or citizen observations are
          stored separately.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* 1. Official Census Values */}
        <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#174b39]">
              Official Census Snapshot
            </span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-[#55645c]">
              v{tree.dataset_version || "—"}
            </span>
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            {officialAttributes.map((attr) => (
              <div key={attr.label} className="flex justify-between gap-3 border-b border-[#dce3dc]/70 pb-1.5 last:border-b-0">
                <dt className="text-[#55645c]">{attr.label}</dt>
                <dd className="font-medium text-right text-[#0e2219] tabular-nums break-all">
                  {attr.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* 2. Team-Collected Field Measurements */}
        <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#174b39]">
              Team Field Observation
            </span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-[#55645c]">
              {latestFieldObs ? latestFieldObs.verification_status : "None logged"}
            </span>
          </div>

          {latestFieldObs ? (
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#55645c]">Observed At</dt>
                <dd className="font-medium tabular-nums">
                  {formatUtcDate(latestFieldObs.observed_at)}
                </dd>
              </div>
              {latestFieldObs.height_m !== null && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Measured Height</dt>
                  <dd className="font-medium tabular-nums">{latestFieldObs.height_m} m</dd>
                </div>
              )}
              {latestFieldObs.girth_cm !== null && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Measured Girth</dt>
                  <dd className="font-medium tabular-nums">{latestFieldObs.girth_cm} cm</dd>
                </div>
              )}
              {latestFieldObs.canopy_diameter_m !== null && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Crown Diameter</dt>
                  <dd className="font-medium tabular-nums">{latestFieldObs.canopy_diameter_m} m</dd>
                </div>
              )}
              {latestFieldObs.crown_density && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Crown Density</dt>
                  <dd className="font-medium">{latestFieldObs.crown_density}</dd>
                </div>
              )}
              {latestFieldObs.health_status && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Observed Health</dt>
                  <dd className="font-medium">{latestFieldObs.health_status}</dd>
                </div>
              )}
              {latestFieldObs.visible_injuries && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#55645c]">Visible Injuries</dt>
                  <dd className="font-medium text-[#b54747]">{latestFieldObs.visible_injuries}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-3 text-xs text-[#55645c] leading-relaxed">
              No independent field-team measurement update has been logged yet. Original census
              attributes remain unmodified.
            </p>
          )}
        </div>

        {/* 3. Citizen Observations & Derived Status */}
        <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#174b39]">
              Citizen &amp; Analytical Summary
            </span>
            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-[#55645c]">
              Derived
            </span>
          </div>

          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#55645c]">Taxonomy Origin</dt>
              <dd className="font-medium text-[#0e2219]">{tree.native_status}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#55645c]">Linked Citizen Reports</dt>
              <dd className="font-medium tabular-nums">{tree.summary_counts.reports}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#55645c]">Field Inspections</dt>
              <dd className="font-medium tabular-nums">{tree.summary_counts.inspections}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#55645c]">Work Orders</dt>
              <dd className="font-medium tabular-nums">{tree.summary_counts.work_orders}</dd>
            </div>
            {latestCitizenObs && (
              <div className="pt-2 border-t border-[#dce3dc] text-[11px] text-[#55645c]">
                Latest citizen note ({latestCitizenObs.verification_status}):{" "}
                <span className="text-[#1d2924]">
                  {latestCitizenObs.health_status || latestCitizenObs.notes || "Logged"}
                </span>
              </div>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
}
