"use client";

import React from "react";
import { Database } from "lucide-react";
import type { TreeSnapshot } from "@/types/trees";
import { SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

export function TreeHistory({ snapshots }: { snapshots: TreeSnapshot[] }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Database className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#0e2219]">
          Immutable Census Snapshots ({snapshots.length})
        </h2>
      </div>

      {snapshots.length === 0 ? (
        <SectionEmptyState
          title="No historical census snapshots available"
          description="Source dataset snapshots are preserved read-only at import time."
        />
      ) : (
        <div className="space-y-3">
          {snapshots.map((snap) => (
            <article
              key={snap.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#0e2219]">
                  {snap.dataset_name || "Dataset Snapshot"} (v{snap.dataset_version || "—"})
                </span>
                <span className="font-mono text-[11px] text-[#55645c]">
                  Imported {formatUtcDate(snap.imported_at)}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[#55645c]">
                Source Feature ID: {snap.source_feature_id || "Not assigned"}
              </p>
              <div className="grid gap-2 sm:grid-cols-3 pt-1">
                {Object.entries(snap.parsed_attributes)
                  .filter(([, val]) => val !== null && val !== "")
                  .map(([key, val]) => (
                    <div key={key} className="rounded bg-white px-2.5 py-1.5 border border-[#dce3dc]/70">
                      <span className="block font-mono text-[10px] uppercase text-[#55645c]">
                        {key.replaceAll("_", " ")}
                      </span>
                      <span className="font-medium text-[#1d2924]">{String(val)}</span>
                    </div>
                  ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
