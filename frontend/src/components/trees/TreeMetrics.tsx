"use client";

import React from "react";
import Link from "next/link";
import { Info, Sprout } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  TreeDetail,
  TreeEnvironmentContext,
  TreeObservation,
} from "@/types/trees";
import {
  SectionEmptyState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";

interface TreeMetricsProps {
  tree: TreeDetail;
  observations: TreeObservation[];
  environment?: TreeEnvironmentContext;
}

export function TreeMetrics({
  tree,
  observations,
  environment,
}: TreeMetricsProps) {
  // Build comparable time-series points ONLY if >= 2 comparable measurements exist
  const measurementPoints = [
    ...(tree.height_m !== null || tree.girth_cm !== null
      ? [
          {
            date: (tree.snapshot_imported_at || "").slice(0, 10) || "Census",
            height_m: tree.height_m,
            girth_cm: tree.girth_cm,
            source: "Census",
          },
        ]
      : []),
    ...observations
      .filter((o) => o.height_m !== null || o.girth_cm !== null)
      .slice()
      .reverse()
      .map((o) => ({
        date: o.observed_at.slice(0, 10),
        height_m: o.height_m,
        girth_cm: o.girth_cm,
        source: o.source_type,
      })),
  ];

  const hasMultipleHeightPoints =
    measurementPoints.filter((p) => p.height_m !== null).length >= 2;
  const hasMultipleGirthPoints =
    measurementPoints.filter((p) => p.girth_cm !== null).length >= 2;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Condition & Health History */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Condition &amp; Growth History
          </p>
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Biological Health &amp; Repeated Observations
          </h2>
        </div>

        {hasMultipleHeightPoints || hasMultipleGirthPoints ? (
          <div className="space-y-2">
            <p className="text-xs text-[#55645c]">
              Comparing repeated biometric measurements across census and field observations:
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={measurementPoints}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#55645c" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#55645c" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#dce3dc",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  {hasMultipleHeightPoints && (
                    <Line
                      type="monotone"
                      dataKey="height_m"
                      name="Height (m)"
                      stroke="#2e6f40"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  )}
                  {hasMultipleGirthPoints && (
                    <Line
                      type="monotone"
                      dataKey="girth_cm"
                      name="Girth (cm)"
                      stroke="#386b8a"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4 text-xs text-[#1d2924]">
            <p className="font-semibold">Single baseline snapshot — no multi-date trend yet</p>
            <p className="mt-1 text-[#55645c] leading-relaxed">
              Only a single observation point exists for this tree ({tree.health_status || "health status not recorded"}).
              Line charts appear automatically once two or more comparable measurements are logged over time.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#55645c]">
            Independent Observations ({observations.length})
          </h3>
          {observations.length === 0 ? (
            <SectionEmptyState
              title="No follow-up observations logged"
              description="Submit a field or citizen observation to track crown condition, injuries, or growth changes without overwriting the source census."
            />
          ) : (
            <ul className="space-y-2">
              {observations.map((obs) => (
                <li
                  key={obs.id}
                  className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/70 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#0e2219]">
                      {obs.source_type} · {obs.verification_status}
                    </span>
                    <span className="font-mono text-[11px] text-[#55645c]">
                      {formatUtcDate(obs.observed_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#55645c]">
                    {obs.health_status ? `Health: ${obs.health_status} · ` : ""}
                    {obs.crown_density ? `Crown: ${obs.crown_density} · ` : ""}
                    {obs.visible_injuries ? `Injuries: ${obs.visible_injuries} · ` : ""}
                    {obs.notes || "Measurement update"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Environmental Context */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
              Neighbourhood Environmental Context
            </p>
            <h2 className="text-lg font-semibold text-[#0e2219]">
              GreenPulse Locality Layers · {environment?.ward_name || tree.ward_name || "Bengaluru"}
            </h2>
          </div>

          <Link
            href={`/app/greenpulse?locality=${encodeURIComponent(
              tree.ward_name || tree.locality || "Bengaluru"
            )}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2e6f40] hover:underline"
          >
            <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
            GreenPulse Scorecard
          </Link>
        </div>

        {environment && (
          <>
            <div className="rounded-xl border border-[#2e6f40]/25 bg-[#e7ece7]/60 p-3.5 flex items-start gap-2.5 text-xs text-[#1d2924]">
              <Info className="h-4 w-4 shrink-0 text-[#174b39] mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{environment.limitation_notice}</p>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3">
                <dt className="font-mono text-[10px] uppercase text-[#55645c]">
                  Locality Vegetation / Canopy
                </dt>
                <dd className="mt-1 text-[#1d2924]">
                  {String(
                    environment.canopy_and_vegetation_context.value ??
                      environment.canopy_and_vegetation_context.status ??
                      "Not connected"
                  )}
                </dd>
              </div>
              <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3">
                <dt className="font-mono text-[10px] uppercase text-[#55645c]">
                  Thermal Context (LST)
                </dt>
                <dd className="mt-1 text-[#1d2924]">
                  {String(
                    environment.thermal_context.value ??
                      environment.thermal_context.status ??
                      "Not connected"
                  )}
                </dd>
              </div>
              <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3">
                <dt className="font-mono text-[10px] uppercase text-[#55645c]">
                  Air-Quality Station Feed
                </dt>
                <dd className="mt-1 text-[#1d2924]">
                  {String(
                    environment.air_quality_context.value ??
                      environment.air_quality_context.status ??
                      "Not connected"
                  )}
                </dd>
              </div>
              <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3">
                <dt className="font-mono text-[10px] uppercase text-[#55645c]">
                  Road / Park Proximity
                </dt>
                <dd className="mt-1 text-[#1d2924]">
                  {String(environment.road_proximity_context.road_or_park || "Not recorded")}
                </dd>
              </div>
            </dl>

            {environment.data_gaps.length > 0 && (
              <div className="text-[11px] text-[#55645c]">
                <p className="font-semibold text-[#1d2924]">Pending Environmental Layers:</p>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {environment.data_gaps.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
