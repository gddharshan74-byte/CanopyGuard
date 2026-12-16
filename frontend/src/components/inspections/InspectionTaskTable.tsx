"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpDown, Calendar, CheckCircle2, ExternalLink, MapPin } from "lucide-react";
import type { InspectionTaskListItem } from "@/types/inspections";
import { CardSkeleton, SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

const STATUS_BADGE_MAP: Record<string, string> = {
  assigned: "bg-amber-50 text-amber-800 border-amber-200",
  accepted: "bg-sky-50 text-sky-800 border-sky-200",
  scheduled: "bg-sky-50 text-sky-800 border-sky-200",
  in_progress: "bg-[#eaf3eb] text-[#143d2c] border-[#b8d4bc]",
  submitted: "bg-[#e4ebe2] text-[#143d2c] border-[#b8d4bc]",
  awaiting_risk_assessment: "bg-[#f3ede2] text-[#7a5111] border-[#dfd2b8]",
  assessment_completed: "bg-[#e8f2ec] text-[#174b39] border-[#b8d4bc]",
  returned: "bg-red-50 text-red-800 border-red-200",
};

const PRIORITY_BADGE_MAP: Record<string, string> = {
  urgent: "bg-red-50 text-red-800 border-red-200",
  high: "bg-amber-50 text-amber-800 border-amber-200",
  normal: "bg-[#f6f7f2] text-[#3f4e46] border-[#dce3dc]",
  low: "bg-[#f6f7f2] text-[#6b7b72] border-[#dce3dc]",
};

interface InspectionTaskTableProps {
  tasks: InspectionTaskListItem[];
  isLoading: boolean;
  sortBy: "created_at" | "due_at" | "status" | "task_reference";
  sortDir: "asc" | "desc";
  onSortChange: (field: "created_at" | "due_at" | "status" | "task_reference") => void;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onAcceptTask: (taskId: string) => void;
  acceptingTaskId: string | null;
}

export function InspectionTaskTable({
  tasks,
  isLoading,
  sortBy,
  sortDir,
  onSortChange,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onAcceptTask,
  acceptingTaskId,
}: InspectionTaskTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <CardSkeleton heightClass="h-16" />
        <CardSkeleton heightClass="h-44" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <SectionEmptyState
        title="No inspection tasks match these filters"
        description="Clear active status or locality filters, or assign an inspection from Officer Case Management."
      />
    );
  }

  const renderSortButton = (
    label: string,
    field: "created_at" | "due_at" | "status" | "task_reference"
  ) => {
    const active = sortBy === field;
    return (
      <button
        type="button"
        onClick={() => onSortChange(field)}
        {...({ "aria-description": `Sort by ${label}` } as Record<string, string>)}
        className={`inline-flex items-center gap-1 font-semibold tracking-wider uppercase text-[11px] hover:text-[#0e2219] ${
          active ? "text-[#143d2c]" : "text-[#55645c]"
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
        {active && <span className="sr-only">({sortDir === "asc" ? "ascending" : "descending"})</span>}
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-[#dce3dc] bg-white overflow-hidden">
      {/* Mobile card stack */}
      <div className="divide-y divide-[#e8ede7] md:hidden">
        {tasks.map((task) => {
          const statusCls =
            STATUS_BADGE_MAP[task.status] ?? "bg-[#f6f7f2] text-[#3f4e46] border-[#dce3dc]";
          const prioCls =
            PRIORITY_BADGE_MAP[task.priority] ?? "bg-[#f6f7f2] text-[#3f4e46] border-[#dce3dc]";
          return (
            <article key={task.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#143d2c]">{task.task_reference}</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#0e2219]">
                    {task.external_tree_id ?? "Unmatched Tree"} · {task.species_common ?? "Species pending"}
                  </p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusCls}`}>
                  {task.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#55645c]">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${prioCls}`}>
                  {task.priority}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {task.locality ?? "Locality unrecorded"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Due {task.due_at ? formatUtcDate(task.due_at) : "Not scheduled"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {task.status === "assigned" && (
                  <button
                    type="button"
                    onClick={() => onAcceptTask(task.id)}
                    disabled={acceptingTaskId === task.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#143d2c] px-3 py-2 text-xs font-semibold text-[#143d2c] hover:bg-[#f1f6f1] min-h-[40px]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {acceptingTaskId === task.id ? "Accepting..." : "Accept Assignment"}
                  </button>
                )}
                <Link
                  href={`/app/inspections/${task.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] min-h-[40px]"
                >
                  Open Workspace
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop responsive table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#dce3dc] bg-[#f8faf7]">
              <th scope="col" className="px-4 py-3">
                {renderSortButton("Reference", "task_reference")}
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Tree & Case
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Locality
              </th>
              <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Inspector & Type
              </th>
              <th scope="col" className="px-4 py-3">
                {renderSortButton("Due Date", "due_at")}
              </th>
              <th scope="col" className="px-4 py-3">
                {renderSortButton("Status", "status")}
              </th>
              <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#55645c]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf1ec] text-sm">
            {tasks.map((task) => {
              const statusCls =
                STATUS_BADGE_MAP[task.status] ?? "bg-[#f6f7f2] text-[#3f4e46] border-[#dce3dc]";
              const prioCls =
                PRIORITY_BADGE_MAP[task.priority] ?? "bg-[#f6f7f2] text-[#3f4e46] border-[#dce3dc]";

              return (
                <tr key={task.id} className="hover:bg-[#fafcf9] transition-colors">
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-mono text-xs font-semibold text-[#143d2c]">
                      {task.task_reference}
                    </div>
                    <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${prioCls}`}>
                      {task.priority}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="font-medium text-[#0e2219]">
                      {task.external_tree_id ?? "Tree pending match"}
                    </div>
                    <div className="text-xs text-[#55645c]">
                      {task.species_common ?? "Species unrecorded"}
                      {task.case_reference ? ` · Case ${task.case_reference}` : ""}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-[#2b3b34]">
                    {task.locality ?? "Unassigned ward"}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="text-xs font-medium text-[#0e2219]">
                      {task.inspector_name ?? "Unassigned"}
                    </div>
                    <div className="text-[11px] capitalize text-[#55645c]">
                      {task.inspection_type.replaceAll("_", " ")}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-[#3f4e46] tabular-nums">
                    {task.due_at ? formatUtcDate(task.due_at) : "Not scheduled"}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusCls}`}>
                      {task.status.replaceAll("_", " ")}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      {task.status === "assigned" && (
                        <button
                          type="button"
                          onClick={() => onAcceptTask(task.id)}
                          disabled={acceptingTaskId === task.id}
                          className="rounded-lg border border-[#143d2c] px-2.5 py-1.5 text-xs font-semibold text-[#143d2c] hover:bg-[#f1f6f1]"
                        >
                          {acceptingTaskId === task.id ? "Accepting..." : "Accept"}
                        </button>
                      )}
                      <Link
                        href={`/app/inspections/${task.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#143d2c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a523b]"
                      >
                        Inspect
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce3dc] bg-[#f8faf7] px-4 py-3 text-xs text-[#55645c]">
        <span className="tabular-nums">
          Page {page} of {Math.max(1, totalPages)} · {totalItems} inspection task{totalItems === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] hover:bg-[#f1f6f1] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] hover:bg-[#f1f6f1] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
