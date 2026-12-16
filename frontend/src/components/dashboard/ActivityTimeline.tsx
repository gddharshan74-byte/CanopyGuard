"use client";

import React from "react";
import Link from "next/link";
import { Activity, ArrowUpRight } from "lucide-react";
import type { ActivityTimelineResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";

interface ActivityTimelineProps {
  data?: ActivityTimelineResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  report_submitted: "Citizen report submitted",
  report_triaged: "Report triaged by coordinator",
  inspection_and_risk_recorded: "Field inspection & risk assessment recorded",
  work_order_created: "Maintenance work order created",
  work_order_verified: "Work order verification completed",
  dataset_ingested: "Dataset release ingested",
  greenpulse_assessment_created: "GreenPulse locality assessment generated",
  user_registered: "User account registered",
};

export function ActivityTimeline({
  data,
  isLoading,
  error,
  onRetry,
}: ActivityTimelineProps) {
  if (error) {
    return (
      <SectionErrorState
        title="Unable to load activity timeline"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !data) {
    return <CardSkeleton heightClass="h-64" />;
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Immutable Audit Stream
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Platform Activity &amp; Audit Timeline
          </h2>
        </div>

        {data.staff_visibility && (
          <Link
            href="/app/admin/audit"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2e6f40] hover:underline"
          >
            Full Audit Log
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {data.events.length === 0 ? (
        <SectionEmptyState
          title="No database audit events recorded yet"
          description="Actual platform events—such as citizen reports, inspections, work orders, and dataset imports—will appear here automatically as actions occur."
        />
      ) : (
        <ol className="relative border-l border-[#dce3dc] ml-3 space-y-4 pl-5">
          {data.events.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className="absolute -left-[25px] top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#2e6f40] ring-4 ring-white"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-[#0e2219] flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
                  {ACTION_LABELS[ev.action] || ev.action.replaceAll("_", " ")}
                </p>
                <time
                  dateTime={ev.created_at}
                  className="font-mono text-[11px] tabular-nums text-[#55645c]"
                >
                  {formatUtcDate(ev.created_at)}
                </time>
              </div>
              <p className="mt-0.5 text-xs text-[#55645c]">
                Entity: <span className="font-mono">{ev.entity_type}</span> ·{" "}
                <span className="font-mono">{ev.entity_id.slice(0, 8)}</span>
                {typeof ev.details?.tree_id === "string" && (
                  <>
                    {" "}
                    ·{" "}
                    <Link
                      href={`/trees/${ev.details.tree_id}`}
                      className="font-semibold text-[#2e6f40] hover:underline"
                    >
                      Open Tree Profile →
                    </Link>
                  </>
                )}
                {ev.entity_type === "tree" && (
                  <>
                    {" "}
                    ·{" "}
                    <Link
                      href={`/trees/${ev.entity_id}`}
                      className="font-semibold text-[#2e6f40] hover:underline"
                    >
                      Open Tree Profile →
                    </Link>
                  </>
                )}
                {ev.actor_name && (
                  <>
                    {" "}
                    · Staff: <strong className="text-[#1d2924]">{ev.actor_name}</strong> (
                    {ev.actor_role})
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
