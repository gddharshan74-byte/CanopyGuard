"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { CaseDashboardHeader } from "@/components/cases/CaseDashboardHeader";
import { CaseKPIGrid } from "@/components/cases/CaseKPIGrid";
import { CaseInbox } from "@/components/cases/CaseInbox";
import { CaseFilters } from "@/components/cases/CaseFilters";
import { CaseTable } from "@/components/cases/CaseTable";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
  SectionRestrictedState,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { caseService } from "@/services/caseService";

function ReportsDashboardContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { token, userRole } = useAuthSession();

  const [tab, setTab] = useState(searchParams.get("tab") || "all");
  const [locality, setLocality] = useState(searchParams.get("locality") || "all");
  const [dateRange, setDateRange] = useState("all");
  const [category, setCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [officerId, setOfficerId] = useState("all");
  const [priority, setPriority] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const isAuthorised =
    userRole === "coordinator" || userRole === "inspector" || userRole === "admin";
  const canCoordinate = userRole === "coordinator" || userRole === "admin";

  const overviewQuery = useQuery({
    queryKey: ["cases-overview", userRole, locality, dateRange],
    queryFn: () => caseService.getOverview(locality, dateRange),
    enabled: Boolean(token && isAuthorised),
  });

  const queueQuery = useQuery({
    queryKey: [
      "cases-queue",
      userRole,
      tab,
      locality,
      category,
      statusFilter,
      officerId,
      priority,
      overdueOnly,
      debouncedQ,
      sortBy,
      sortDir,
      page,
    ],
    queryFn: () =>
      caseService.listQueue({
        tab,
        locality,
        category,
        status_filter: statusFilter,
        assigned_officer_id: officerId,
        priority,
        overdue_only: overdueOnly,
        q: debouncedQ,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        page_size: 15,
      }),
    enabled: Boolean(token && isAuthorised),
  });

  function refreshAll() {
    queryClient.invalidateQueries({ queryKey: ["cases-overview"] });
    queryClient.invalidateQueries({ queryKey: ["cases-queue"] });
  }

  function handleResetFilters() {
    setTab("all");
    setLocality("all");
    setDateRange("all");
    setCategory("all");
    setStatusFilter("all");
    setOfficerId("all");
    setPriority("all");
    setOverdueOnly(false);
    setSearchInput("");
    setPage(1);
  }

  async function handleBulkMoveUnderReview() {
    if (!canCoordinate || selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          caseService.updateStatus(id, "under_review", "Bulk coordinator review").catch(() => null)
        )
      );
      setSelectedIds([]);
      refreshAll();
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleExportCsv() {
    if (!token) return;
    const url = caseService.getExportUrl(tab, locality);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = "canopyguard-cases-export.csv";
    a.click();
    URL.revokeObjectURL(objUrl);
  }

  return (
    <AppShell
      title="Environmental Case Management"
      hideDefaultHeader
      breadcrumbs={[
        { label: "CanopyGuard", href: "/" },
        { label: "Case Management" },
      ]}
    >
      {!token || !isAuthorised ? (
        <div className="space-y-4">
          <SectionRestrictedState reason="Environmental Case Management is restricted to authorised Coordinator, Inspector, and Admin accounts." />
          <Link
            href="/login"
            className="inline-flex rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white"
          >
            Sign in with Operational Account →
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <CaseDashboardHeader
            search={searchInput}
            onSearchChange={setSearchInput}
            locality={locality}
            onLocalityChange={(v) => {
              setLocality(v);
              setPage(1);
            }}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            localities={queueQuery.data?.available_filters.localities ?? []}
            isFetching={overviewQuery.isFetching || queueQuery.isFetching}
            onRefresh={refreshAll}
            canExport={canCoordinate}
            onExportCsv={handleExportCsv}
          />

          <CaseKPIGrid
            overview={overviewQuery.data}
            isLoading={overviewQuery.isLoading}
            onSelectTab={(nextTab, overdue) => {
              setTab(nextTab);
              setOverdueOnly(Boolean(overdue));
              setPage(1);
            }}
          />

          <CaseInbox
            activeTab={tab}
            onTabChange={(nextTab) => {
              setTab(nextTab);
              setOverdueOnly(false);
              setPage(1);
            }}
            tabCounts={queueQuery.data?.available_filters.tab_counts ?? overviewQuery.data?.tab_counts}
          />

          <CaseFilters
            category={category}
            onCategoryChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
            statusFilter={statusFilter}
            onStatusFilterChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            officerId={officerId}
            onOfficerIdChange={(v) => {
              setOfficerId(v);
              setPage(1);
            }}
            priority={priority}
            onPriorityChange={(v) => {
              setPriority(v);
              setPage(1);
            }}
            overdueOnly={overdueOnly}
            onOverdueOnlyChange={(v) => {
              setOverdueOnly(v);
              setPage(1);
            }}
            categories={queueQuery.data?.available_filters.categories ?? []}
            statuses={queueQuery.data?.available_filters.statuses ?? []}
            officers={queueQuery.data?.available_filters.officers ?? []}
            onReset={handleResetFilters}
          />

          {canCoordinate && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2e6f40]/35 bg-[#e7ece7]/60 px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#0e2219]">
                {selectedIds.length} case(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={handleBulkMoveUnderReview}
                  className="rounded-lg bg-[#0e2219] px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                >
                  {bulkBusy ? "Updating..." : "Mark Under Review"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 font-medium"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {queueQuery.error ? (
            <SectionErrorState
              title="Unable to load case queue"
              message={(queueQuery.error as Error).message}
              onRetry={() => queueQuery.refetch()}
            />
          ) : queueQuery.isLoading || !queueQuery.data ? (
            <CardSkeleton heightClass="h-80" />
          ) : queueQuery.data.items.length === 0 ? (
            <SectionEmptyState
              title="No matching cases in this queue"
              description="Submitted citizen reports from /report enter this inbox automatically."
              action={
                <Link
                  href="/report"
                  className="inline-flex rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#174b39]"
                >
                  Open Citizen Report Form
                </Link>
              }
            />
          ) : (
            <>
              <CaseTable
                items={queueQuery.data.items}
                sortBy={sortBy}
                sortDir={sortDir}
                onSort={(col) => {
                  if (sortBy === col) {
                    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                  } else {
                    setSortBy(col);
                    setSortDir("asc");
                  }
                  setPage(1);
                }}
                selectedIds={selectedIds}
                onToggleSelect={(id) =>
                  setSelectedIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce3dc] bg-white px-4 py-3 text-xs text-[#55645c]">
                <span className="tabular-nums">
                  Page {queueQuery.data.pagination.page} of{" "}
                  {Math.max(1, queueQuery.data.pagination.total_pages)} ·{" "}
                  {queueQuery.data.pagination.total_items} cases
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-[#dce3dc] px-3 py-1.5 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= queueQuery.data.pagination.total_pages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-[#dce3dc] px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function ReportsQueuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading Case Management...
        </div>
      }
    >
      <ReportsDashboardContent />
    </Suspense>
  );
}
