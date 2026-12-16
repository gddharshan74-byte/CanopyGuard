"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, ArrowUpRight, Download, Search, X } from "lucide-react";
import type { ReportRecordItem, ReportsAnalyticsResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
  SectionRestrictedState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";

interface ReportsOverviewProps {
  data?: ReportsAnalyticsResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (val: string) => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  sortBy: string;
  sortDir: "asc" | "desc";
  onSortChange: (col: string) => void;
  page: number;
  onPageChange: (p: number) => void;
}

function StatusPill({ status, isOverdue }: { status: string; isOverdue?: boolean }) {
  const normalized = status.toLowerCase();
  let cls = "bg-[#e7ece7] text-[#174b39]";
  if (isOverdue || normalized === "submitted") {
    cls = isOverdue ? "bg-[#b54747]/15 text-[#b54747]" : "bg-[#b7791f]/15 text-[#8a5812]";
  } else if (normalized === "verified" || normalized === "completed" || normalized === "closed") {
    cls = "bg-[#2e6f40]/15 text-[#174b39]";
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {status.replaceAll("_", " ")}
      {isOverdue && " · Overdue"}
    </span>
  );
}

export function ReportsOverview({
  data,
  isLoading,
  error,
  onRetry,
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  sortDir,
  onSortChange,
  page,
  onPageChange,
}: ReportsOverviewProps) {
  const [selectedReport, setSelectedReport] = useState<ReportRecordItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchId = useId();
  const statusId = useId();
  const priorityId = useId();
  const captionId = useId();

  function openReportDialog(item: ReportRecordItem) {
    setSelectedReport(item);
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }

  function closeReportDialog() {
    const d = dialogRef.current;
    if (d?.open) d.close();
  }

  function exportCsv() {
    if (!data || data.restricted || data.items.length === 0) return;
    const header = [
      "reference_code",
      "tree_id",
      "category",
      "locality",
      "submitted_at",
      "status",
      "priority",
      "is_overdue",
    ];
    const rows = data.items.map((r) => [
      r.reference_code,
      r.external_tree_id || r.tree_id || "",
      r.category,
      r.locality,
      r.created_at,
      r.status,
      r.priority,
      String(r.is_overdue),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `canopyguard-reports-page-${data.pagination.page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (error) {
    return (
      <SectionErrorState
        title="Unable to load citizen reporting overview"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !data) {
    return <CardSkeleton heightClass="h-96" />;
  }

  const { summary } = data;
  const summaryStrip = [
    { label: "New Reports", value: summary.new_reports },
    { label: "Awaiting Review", value: summary.awaiting_review },
    { label: "Assigned", value: summary.assigned },
    { label: "Requiring Inspection", value: summary.requiring_inspection },
    { label: "Resolved Cases", value: summary.resolved_cases },
    { label: `Overdue (>${summary.overdue_threshold_days}d)`, value: summary.overdue_reports, danger: summary.overdue_reports > 0 },
  ];

  const sortableHeaders: Array<{ key: string; label: string }> = [
    { key: "reference_code", label: "Case Ref" },
    { key: "category", label: "Issue Category" },
    { key: "ward_name", label: "Locality" },
    { key: "created_at", label: "Submitted" },
    { key: "status", label: "Status" },
    { key: "priority", label: "Priority" },
  ];

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Citizen Reporting Overview
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Public Observations &amp; Case Triage
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!data.restricted && data.items.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 text-xs font-medium text-[#1d2924] hover:bg-[#f6f7f2]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
          <Link
            href="/app/reports"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0e2219] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#174b39]"
          >
            Open Triage Queue
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {summaryStrip.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] px-3.5 py-3"
          >
            <p className="text-[11px] text-[#55645c]">{item.label}</p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                item.danger ? "text-[#b54747]" : "text-[#0e2219]"
              }`}
            >
              {item.value.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {data.restricted ? (
        <SectionRestrictedState
          reason={
            data.restriction_reason ||
            "Sign in with Inspector, Coordinator, or Admin credentials to view individual report records."
          }
        />
      ) : (
        <>
          {/* Table Filters */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label htmlFor={searchId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                Filter Reports
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#55645c]" aria-hidden="true" />
                <input
                  id={searchId}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="Reference, category, or ward..."
                  className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] pl-8 pr-3 py-1.5 text-xs text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none min-h-[36px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor={statusId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                Status
              </label>
              <select
                id={statusId}
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs text-[#1d2924] min-h-[36px]"
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="triaged">Triaged</option>
                <option value="inspection_scheduled">Inspection scheduled</option>
                <option value="inspected">Inspected</option>
                <option value="work_order_created">Work order created</option>
                <option value="verified">Verified</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label htmlFor={priorityId} className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c] mb-1">
                Priority
              </label>
              <select
                id={priorityId}
                value={priorityFilter}
                onChange={(e) => onPriorityFilterChange(e.target.value)}
                className="rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-2.5 py-1.5 text-xs text-[#1d2924] min-h-[36px]"
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {data.items.length === 0 ? (
            <SectionEmptyState
              title="No matching citizen reports"
              description="No reports match the current locality, status, or search filters. Public users can submit observations via /report."
              action={
                <Link
                  href="/report"
                  className="inline-flex rounded-lg border border-[#dce3dc] bg-white px-3.5 py-1.5 text-xs font-medium text-[#174b39] hover:bg-[#f6f7f2]"
                >
                  Open Public Report Form
                </Link>
              }
            />
          ) : (
            <>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={captionId}
                className="cg-table-region rounded-xl border border-[#dce3dc]"
              >
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <caption id={captionId} className="visually-hidden">
                    Recent citizen reports table with sorting and case inspection
                  </caption>
                  <thead className="border-b border-[#dce3dc] bg-[#f6f7f2] font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
                    <tr>
                      {sortableHeaders.slice(0, 1).map((h) => (
                        <th
                          key={h.key}
                          scope="col"
                          aria-sort={
                            sortBy === h.key
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                          className="p-0"
                        >
                          <button
                            type="button"
                            onClick={() => onSortChange(h.key)}
                            {...({ "aria-description": "Sortable" } as Record<string, string>)}
                            className="flex w-full items-center gap-1 px-4 py-3 text-left font-medium hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2e6f40]"
                          >
                            {h.label}
                            <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </th>
                      ))}
                      <th scope="col" className="px-4 py-3 font-medium">
                        Tree ID
                      </th>
                      {sortableHeaders.slice(1).map((h) => (
                        <th
                          key={h.key}
                          scope="col"
                          aria-sort={
                            sortBy === h.key
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                          className="p-0"
                        >
                          <button
                            type="button"
                            onClick={() => onSortChange(h.key)}
                            {...({ "aria-description": "Sortable" } as Record<string, string>)}
                            className="flex w-full items-center gap-1 px-4 py-3 text-left font-medium hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2e6f40]"
                          >
                            {h.label}
                            <ArrowDownUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </th>
                      ))}
                      <th scope="col" className="px-4 py-3 font-medium text-right">
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dce3dc]">
                    {data.items.map((item) => (
                      <tr key={item.id} className="hover:bg-[#f6f7f2]/70">
                        <th scope="row" className="px-4 py-3 font-mono font-semibold text-[#0e2219]">
                          {item.reference_code}
                        </th>
                        <td className="px-4 py-3 font-mono text-[#55645c]">
                          {item.external_tree_id || (item.tree_id ? item.tree_id.slice(0, 8) : "Unmatched")}
                        </td>
                        <td className="px-4 py-3 capitalize text-[#1d2924]">
                          {item.category.replaceAll("_", " ")}
                        </td>
                        <td className="px-4 py-3 text-[#55645c]">{item.locality}</td>
                        <td className="px-4 py-3 tabular-nums text-[#55645c]">
                          {formatUtcDate(item.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={item.status} isOverdue={item.is_overdue} />
                        </td>
                        <td className="px-4 py-3 uppercase font-mono text-[11px] text-[#1d2924]">
                          {item.priority}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openReportDialog(item)}
                            className="font-semibold text-[#2e6f40] hover:underline"
                          >
                            Inspect Case
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#55645c]">
                <span className="tabular-nums">
                  Page {data.pagination.page} of {Math.max(1, data.pagination.total_pages)} ·{" "}
                  {data.pagination.total_items} matching cases
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] disabled:opacity-40 hover:bg-[#f6f7f2]"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= data.pagination.total_pages}
                    onClick={() => onPageChange(page + 1)}
                    className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium text-[#1d2924] disabled:opacity-40 hover:bg-[#f6f7f2]"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Native <dialog> Case Detail Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="case-detail-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) closeReportDialog();
        }}
        className="cg-modal-dialog"
      >
        {selectedReport && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#dce3dc] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#2e6f40]">
                  Case Reference · {selectedReport.reference_code}
                </p>
                <h3 id="case-detail-title" className="mt-1 text-lg font-semibold text-[#0e2219] capitalize">
                  {selectedReport.category.replaceAll("_", " ")}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeReportDialog}
                aria-label="Close case details"
                className="rounded-lg p-1.5 text-[#55645c] hover:bg-[#f6f7f2] hover:text-[#0e2219]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-[#55645c]">Locality</dt>
                <dd className="mt-0.5 font-medium text-[#1d2924]">{selectedReport.locality}</dd>
              </div>
              <div>
                <dt className="text-[#55645c]">Status &amp; Priority</dt>
                <dd className="mt-0.5 flex items-center gap-2">
                  <StatusPill status={selectedReport.status} isOverdue={selectedReport.is_overdue} />
                  <span className="font-mono uppercase">{selectedReport.priority}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[#55645c]">Coordinates</dt>
                <dd className="mt-0.5 font-mono text-[#1d2924]">
                  {selectedReport.latitude.toFixed(5)}, {selectedReport.longitude.toFixed(5)}
                </dd>
              </div>
              <div>
                <dt className="text-[#55645c]">Submitted</dt>
                <dd className="mt-0.5 tabular-nums text-[#1d2924]">
                  {formatUtcDate(selectedReport.created_at)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
                Observation Description
              </p>
              <p className="mt-1.5 text-sm text-[#1d2924] leading-relaxed">
                {selectedReport.description}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {selectedReport.tree_id && (
                <Link
                  href={`/trees/${selectedReport.tree_id}`}
                  className="rounded-lg border border-[#dce3dc] px-3.5 py-2 text-xs font-medium text-[#1d2924] hover:bg-[#f6f7f2]"
                >
                  View Matched Tree
                </Link>
              )}
              <Link
                href={`/app/reports/${selectedReport.id}`}
                className="rounded-lg border border-[#dce3dc] px-3.5 py-2 text-xs font-medium text-[#174b39] hover:bg-[#f6f7f2]"
              >
                Open Officer Case
              </Link>
              <Link
                href={`/app/inspections?reportId=${selectedReport.id}${
                  selectedReport.tree_id ? `&treeId=${selectedReport.tree_id}` : ""
                }`}
                className="rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39]"
              >
                Inspect &amp; Score Risk
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
