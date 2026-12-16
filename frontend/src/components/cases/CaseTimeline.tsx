"use client";

import React from "react";
import type { CaseActivityItem } from "@/types/cases";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

export function CaseTimeline({ items }: { items: CaseActivityItem[] }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <h2 className="text-base font-semibold text-[#0e2219]">
        Case Audit Timeline ({items.length})
      </h2>

      {items.length === 0 ? (
        <p className="text-xs text-[#55645c]">No audit events recorded yet.</p>
      ) : (
        <ol className="relative border-l border-[#dce3dc] ml-2.5 space-y-3 pl-4 text-xs">
          {items.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-[#2e6f40]"
                aria-hidden="true"
              />
              <div className="flex flex-wrap justify-between gap-1">
                <span className="font-semibold text-[#0e2219] capitalize">
                  {ev.action.replaceAll("_", " ")}
                </span>
                <span className="font-mono text-[10px] text-[#55645c]">
                  {formatUtcDate(ev.created_at)}
                </span>
              </div>
              {ev.actor_name && (
                <p className="text-[11px] text-[#55645c]">
                  By {ev.actor_name} ({ev.actor_role})
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
