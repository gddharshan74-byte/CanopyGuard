"use client";

import React from "react";
import Link from "next/link";
import { Wrench } from "lucide-react";
import type { TreeWorkOrdersResponse } from "@/types/trees";
import { SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

export function TreeMaintenance({ data }: { data?: TreeWorkOrdersResponse }) {
  const items = data?.items ?? [];

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Wrench className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#0e2219]">
          Maintenance &amp; Verification History ({data?.total_count ?? 0})
        </h2>
      </div>

      {items.length === 0 ? (
        <SectionEmptyState
          title="No maintenance work orders recorded"
          description="Work orders created from inspections or triage assessments appear here with completion evidence and verification state."
        />
      ) : (
        <ul className="space-y-2.5">
          {items.map((w) => (
            <li
              key={w.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/70 p-3.5 text-xs space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#0e2219]">{w.title}</span>
                  <span className="ml-2 capitalize text-[#55645c]">
                    ({w.action_type.replaceAll("_", " ")})
                  </span>
                </div>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                  {w.status.replaceAll("_", " ")}
                </span>
              </div>

              <p className="text-[11px] text-[#55645c] tabular-nums">
                Created {formatUtcDate(w.created_at)}
                {w.verified_at ? ` · Verified ${formatUtcDate(w.verified_at)}` : " · Awaiting verification"}
              </p>

              {w.instructions && <p className="text-[#1d2924]">{w.instructions}</p>}
              {w.completion_notes && (
                <p className="text-[#55645c]">Completion notes: {w.completion_notes}</p>
              )}

              {!data?.restricted_details && (
                <Link
                  href={`/app/work-orders/${w.id}`}
                  className="inline-block font-semibold text-[#2e6f40] hover:underline"
                >
                  Open Work Order →
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
