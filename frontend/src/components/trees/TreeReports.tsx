"use client";

import React from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import type { TreeReportsResponse } from "@/types/trees";
import { SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

export function TreeReports({
  treeId,
  data,
}: {
  treeId: string;
  data?: TreeReportsResponse;
}) {
  const items = data?.items ?? [];

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Citizen Report History ({data?.total_count ?? 0})
          </h2>
        </div>
        <Link
          href={`/report?treeId=${encodeURIComponent(treeId)}`}
          className="text-xs font-semibold text-[#2e6f40] hover:underline"
        >
          + Submit Report for This Tree
        </Link>
      </div>

      {data?.restricted_private_details && items.length > 0 && (
        <p className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-[11px] text-[#55645c]">
          Public privacy mode: only case references, categories, and statuses are shown. Private
          reporter details require authorised staff permissions.
        </p>
      )}

      {items.length === 0 ? (
        <SectionEmptyState
          title="No citizen reports linked to this tree"
          description="Submit an issue from this profile to link an observation directly to this tree's coordinates and identity."
        />
      ) : (
        <ul className="space-y-2.5">
          {items.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/70 p-3.5 text-xs space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    href={!data?.restricted_private_details ? `/app/reports/${r.id}` : `/track/${r.reference_code}`}
                    className="font-mono font-semibold text-[#0e2219] hover:underline"
                  >
                    {r.reference_code}
                  </Link>
                  <span className="capitalize text-[#1d2924]">
                    {r.category.replaceAll("_", " ")}
                  </span>
                </div>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                  {r.status.replaceAll("_", " ")}
                </span>
              </div>
              <p className="text-[11px] text-[#55645c] tabular-nums">
                Submitted {formatUtcDate(r.created_at)} · Priority: {r.priority} · Evidence:{" "}
                {r.has_evidence ? "Attached" : "None"}
              </p>
              {r.description && <p className="text-xs text-[#1d2924]">{r.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
