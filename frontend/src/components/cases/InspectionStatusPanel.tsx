"use client";

import React from "react";
import Link from "next/link";
import type { CaseDetail } from "@/types/cases";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

export function InspectionStatusPanel({ detail }: { detail: CaseDetail }) {
  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-3">
      <h2 className="text-base font-semibold text-[#0e2219]">
        Inspection Tasks ({detail.inspection_tasks.length})
      </h2>
      {detail.inspection_tasks.length === 0 ? (
        <p className="text-xs text-[#55645c]">Not assigned yet.</p>
      ) : (
        <ul className="space-y-2.5 text-xs">
          {detail.inspection_tasks.map((task) => (
            <li
              key={task.id}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-[#0e2219]">
                  {task.task_reference}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                  {task.status.replaceAll("_", " ")}
                </span>
              </div>
              <p className="text-[#55645c]">
                Inspector: {task.inspector_name || "Assigned"} · Type:{" "}
                {task.inspection_type.replaceAll("_", " ")}
              </p>
              {task.due_at && (
                <p className="text-[11px] text-[#55645c]">Due: {formatUtcDate(task.due_at)}</p>
              )}
              <Link
                href={`/app/inspections/${task.id}`}
                className="inline-block font-semibold text-[#2e6f40] hover:underline"
              >
                Open Field Workspace →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
