"use client";

import React from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import type { TreeTimelineEvent } from "@/types/trees";
import { SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

export function TreeTimeline({ events }: { events: TreeTimelineEvent[] }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#0e2219]">
          Chronological Tree Event Timeline ({events.length})
        </h2>
      </div>

      {events.length === 0 ? (
        <SectionEmptyState
          title="No historical events recorded"
          description="Database events for census imports, observations, reports, inspections, and maintenance will appear chronologically here."
        />
      ) : (
        <ol className="relative border-l border-[#dce3dc] ml-3 space-y-4 pl-5">
          {events.map((ev) => (
            <li key={ev.event_id} className="relative">
              <span
                className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#2e6f40] ring-4 ring-white"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#0e2219]">{ev.title}</p>
                  <span className="rounded bg-[#f6f7f2] px-2 py-0.5 font-mono text-[10px] text-[#55645c]">
                    {ev.source_type}
                  </span>
                </div>
                <time
                  dateTime={ev.timestamp}
                  className="font-mono text-[11px] tabular-nums text-[#55645c]"
                >
                  {formatUtcDate(ev.timestamp)}
                </time>
              </div>
              <p className="mt-1 text-xs text-[#55645c]">{ev.summary}</p>
              {ev.link && (
                <Link
                  href={ev.link}
                  className="mt-1 inline-block text-xs font-semibold text-[#2e6f40] hover:underline"
                >
                  Inspect Record →
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
