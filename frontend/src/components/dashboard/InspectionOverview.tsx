"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Info, SearchCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { InspectionsAnalyticsResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
  SectionRestrictedState,
} from "@/components/dashboard/DashboardShared";

interface InspectionOverviewProps {
  data?: InspectionsAnalyticsResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

const HAZARD_COLORS: Record<string, string> = {
  critical: "#8b2635",
  high: "#b54747",
  moderate: "#b7791f",
  low: "#2e6f40",
};

export function InspectionOverview({
  data,
  isLoading,
  error,
  onRetry,
}: InspectionOverviewProps) {
  if (error) {
    return (
      <SectionErrorState
        title="Unable to load inspection & risk overview"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !data) {
    return <CardSkeleton heightClass="h-80" />;
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Arboricultural Field Science
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Inspection &amp; Structural Risk Overview
          </h2>
        </div>

        <Link
          href="/app/inspections"
          className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#174b39] hover:bg-[#f6f7f2]"
        >
          <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Field Inspections
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Explicit Conceptual Distinction */}
      <div className="rounded-xl border border-[#2e6f40]/25 bg-[#e7ece7]/55 px-4 py-3 flex items-start gap-2.5 text-xs text-[#1d2924]">
        <Info className="h-4 w-4 shrink-0 text-[#174b39] mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong>Methodology distinction:</strong> {data.concept_note}
        </p>
      </div>

      {data.restricted || !data.summary ? (
        <SectionRestrictedState
          reason={
            data.restriction_reason ||
            "Inspection and risk records require Inspector, Coordinator, Researcher, or Admin access."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5">
              <p className="text-[11px] text-[#55645c]">Pending Inspections</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0e2219]">
                {data.summary.pending_inspections}
              </p>
            </div>
            <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5">
              <p className="text-[11px] text-[#55645c]">Completed Inspections</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0e2219]">
                {data.summary.completed_inspections}
              </p>
            </div>
            <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5">
              <p className="text-[11px] text-[#55645c]">Reinspection Required</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#b7791f]">
                {data.summary.reinspection_required}
              </p>
            </div>
            <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5">
              <p className="text-[11px] text-[#55645c]">Assessment Completeness</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#2e6f40]">
                {data.summary.completeness_pct !== null
                  ? `${data.summary.completeness_pct}%`
                  : "Not available"}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0e2219]">
                Recorded Hazard Classifications
              </h3>
              <p className="text-xs text-[#55645c]">
                Bengaluru Urban Forest Manual risk tiers across inspected trees
              </p>
              {data.summary.inspections_with_risk_assessment > 0 ? (
                <div className="mt-3 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.hazard_classifications}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" vertical={false} />
                      <XAxis dataKey="tier" tick={{ fontSize: 11, fill: "#55645c" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#55645c" }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "8px",
                          borderColor: "#dce3dc",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" name="Assessments" radius={[4, 4, 0, 0]}>
                        {data.hazard_classifications.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={HAZARD_COLORS[entry.key] || "#2e6f40"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-3">
                  <SectionEmptyState
                    title="No risk assessments recorded"
                    description="Record an on-site inspection to compute a Bengaluru Urban Forest Manual hazard tier."
                  />
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0e2219]">
                Recent Field Inspections
              </h3>
              <p className="text-xs text-[#55645c]">
                Latest recorded structural findings and risk scores
              </p>
              {data.recent_inspections.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {data.recent_inspections.slice(0, 4).map((insp) => (
                    <li
                      key={insp.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#0e2219] truncate">
                          {insp.external_tree_id || insp.tree_id.slice(0, 8)} ·{" "}
                          {insp.trunk_condition.replaceAll("_", " ")}
                        </p>
                        <p className="text-[11px] text-[#55645c]">
                          {insp.ward_name || "Bengaluru"} ·{" "}
                          {new Date(insp.inspected_at).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {insp.risk_tier && (
                          <span className="rounded px-2 py-0.5 font-mono text-[10px] uppercase bg-white border border-[#dce3dc] text-[#1d2924]">
                            {insp.risk_tier} ({insp.composite_risk_score})
                          </span>
                        )}
                        <Link
                          href={`/app/risk/${insp.id}`}
                          className="font-semibold text-[#2e6f40] hover:underline"
                        >
                          Risk →
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-3">
                  <SectionEmptyState
                    title="No field inspections recorded yet"
                    description="Use Field Inspections to capture trunk, root-zone, lean, and canopy dieback observations."
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
