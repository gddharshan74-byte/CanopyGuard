"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { InspectionDashboard } from "@/components/inspections/InspectionDashboard";
import { InspectionTaskTable } from "@/components/inspections/InspectionTaskTable";
import { InspectionMap } from "@/components/inspections/InspectionMap";
import { SectionErrorState, SectionRestrictedState } from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { inspectionService } from "@/services/inspectionService";
import { apiFetch } from "@/lib/api";

interface QuickTreeOption {
  id: string;
  external_tree_id: string | null;
  species_common: string | null;
  ward_name: string | null;
}

export default function FieldInspectionsPage() {
  const { token, userRole } = useAuthSession();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [assignedToMe, setAssignedToMe] = useState(false);
  const [locality, setLocality] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateRange, setDateRange] = useState<"all" | "7d" | "30d" | "90d">("all");
  const [searchInput, setSearchInput] = useState("");
  const [sortBy, setSortBy] = useState<"created_at" | "due_at" | "status" | "task_reference">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [showAdHocModal, setShowAdHocModal] = useState(false);
  const [adHocTreeId, setAdHocTreeId] = useState("");
  const [adHocTrunk, setAdHocTrunk] = useState("sound");
  const [adHocRoot, setAdHocRoot] = useState("stable");
  const [adHocDieback, setAdHocDieback] = useState(5);
  const [adHocLean, setAdHocLean] = useState(2);
  const [adHocTarget, setAdHocTarget] = useState("moderate");
  const [adHocNotes, setAdHocNotes] = useState("");

  const normalizedRole = (userRole ?? "").toLowerCase();
  const isAuthorised =
    !token || ["inspector", "coordinator", "admin"].includes(normalizedRole);

  const dashboardQuery = useQuery({
    queryKey: [
      "inspection-dashboard",
      assignedToMe,
      locality,
      statusFilter,
      dateRange,
      searchInput,
      sortBy,
      sortDir,
      page,
    ],
    queryFn: () =>
      inspectionService.getDashboard({
        assigned_to_me: assignedToMe,
        locality: locality || undefined,
        status_filter: statusFilter || undefined,
        date_range: dateRange,
        q: searchInput.trim() || undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        page_size: 12,
      }),
    enabled: Boolean(token && isAuthorised),
  });

  const treesLookupQuery = useQuery({
    queryKey: ["inspection-quick-trees"],
    queryFn: () =>
      apiFetch<{ items: QuickTreeOption[] }>("/trees?page=1&page_size=30").then((r) => r.items),
    enabled: Boolean(token && showAdHocModal),
  });

  const acceptMutation = useMutation({
    mutationFn: (taskId: string) => inspectionService.acceptTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspection-dashboard"] });
    },
  });

  const adHocMutation = useMutation({
    mutationFn: () =>
      inspectionService.createStandalone({
        tree_id: adHocTreeId,
        trunk_condition: adHocTrunk,
        root_zone_condition: adHocRoot,
        canopy_dieback_pct: Number(adHocDieback),
        lean_angle_deg: Number(adHocLean),
        pest_or_disease_signs: false,
        target_occupancy: adHocTarget,
        inspection_notes: adHocNotes.trim(),
      }),
    onSuccess: (created) => {
      setShowAdHocModal(false);
      setAdHocNotes("");
      queryClient.invalidateQueries({ queryKey: ["inspection-dashboard"] });
      router.push(`/app/inspections/${created.id}`);
    },
  });

  const handleSortChange = (field: "created_at" | "due_at" | "status" | "task_reference") => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const localities = useMemo(
    () => dashboardQuery.data?.available_filters.localities ?? [],
    [dashboardQuery.data]
  );

  return (
    <AppShell breadcrumbs={[{ label: "CanopyGuard", href: "/app/overview" }, { label: "Field Inspections" }]}>
      <div className="space-y-6 pb-10">
        {/* Header */}
        <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
                CANOPYGUARD / FIELD INSPECTIONS
              </p>
              <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]">
                Field Inspection Workspace
              </h1>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#55645c]">
                Manage assigned tree inspections, record environmental observations and submit
                verified field evidence.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {token && isAuthorised && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowAdHocModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2] min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Record Standalone Inspection
                  </button>
                  <button
                    type="button"
                    onClick={() => dashboardQuery.refetch()}
                    disabled={dashboardQuery.isFetching}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50 min-h-[40px]"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${dashboardQuery.isFetching ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Refresh Queue
                  </button>
                </>
              )}
            </div>
          </div>

          {token && isAuthorised && (
            <div className="mt-6 pt-5 border-t border-[#dce3dc] grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
              <div>
                <label
                  htmlFor="insp-search"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Search task / tree / case
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b7b72]"
                    aria-hidden="true"
                  />
                  <input
                    id="insp-search"
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setPage(1);
                    }}
                    placeholder="INSP-..., Tree ID, Case ref"
                    className="w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] pl-9 pr-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="insp-locality"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Locality / Ward
                </label>
                <select
                  id="insp-locality"
                  value={locality}
                  onChange={(e) => {
                    setLocality(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none"
                >
                  <option value="">All localities</option>
                  {localities.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="insp-status"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Workflow Stage
                </label>
                <select
                  id="insp-status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none"
                >
                  <option value="">All stages</option>
                  <option value="assigned">Assigned</option>
                  <option value="accepted">Accepted / Scheduled</option>
                  <option value="in_progress">In Progress</option>
                  <option value="awaiting_risk_assessment">Awaiting Risk Assessment</option>
                  <option value="assessment_completed">Assessment Completed</option>
                  <option value="returned">Returned for Revision</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="insp-date-range"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Assigned Window
                </label>
                <select
                  id="insp-date-range"
                  value={dateRange}
                  onChange={(e) => {
                    setDateRange(e.target.value as "all" | "7d" | "30d" | "90d");
                    setPage(1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm text-[#1d2924] focus:border-[#2e6f40] focus:bg-white focus:outline-none"
                >
                  <option value="all">All dates</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 py-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1d2924] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignedToMe}
                    onChange={(e) => {
                      setAssignedToMe(e.target.checked);
                      setPage(1);
                    }}
                    className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c] focus:ring-[#2e6f40]"
                  />
                  Assigned to me only
                </label>
              </div>
            </div>
          )}
        </section>

        {!token ? (
          <section className="rounded-2xl border border-[#dce3dc] bg-white p-6 text-center space-y-3">
            <ShieldAlert className="mx-auto h-8 w-8 text-[#2e6f40]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#0e2219]">Inspector Sign-In Required</h2>
            <p className="mx-auto max-w-md text-sm text-[#55645c]">
              Sign in with an Inspector, Coordinator, or Administrator account to view field
              assignments and submit verified tree observations.
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg bg-[#143d2c] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1b5039]"
              >
                Sign in to CanopyGuard
              </Link>
            </div>
          </section>
        ) : !isAuthorised ? (
          <SectionRestrictedState reason="Field inspection assignments and technical observation forms are restricted to authorised inspectors, coordinators, and administrators." />
        ) : dashboardQuery.error ? (
          <SectionErrorState
            message={dashboardQuery.error.message}
            onRetry={() => dashboardQuery.refetch()}
          />
        ) : (
          <>
            <InspectionDashboard
              summary={dashboardQuery.data?.summary}
              activeStatusFilter={statusFilter}
              onSelectStatusFilter={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              isLoading={dashboardQuery.isLoading}
            />

            <InspectionMap mapFeatures={dashboardQuery.data?.map_features} />

            <InspectionTaskTable
              tasks={dashboardQuery.data?.tasks ?? []}
              isLoading={dashboardQuery.isLoading}
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              page={dashboardQuery.data?.pagination.page ?? 1}
              totalPages={dashboardQuery.data?.pagination.total_pages ?? 1}
              totalItems={dashboardQuery.data?.pagination.total_items ?? 0}
              onPageChange={setPage}
              onAcceptTask={(taskId) => acceptMutation.mutate(taskId)}
              acceptingTaskId={acceptMutation.isPending ? acceptMutation.variables ?? null : null}
            />
          </>
        )}
      </div>

      {/* Optional direct standalone inspection modal when no case assignment exists */}
      {showAdHocModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adhoc-insp-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#dce3dc] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="adhoc-insp-title" className="text-lg font-semibold text-[#0e2219]">
                  Record Standalone Field Inspection
                </h2>
                <p className="text-xs text-[#55645c]">
                  Creates a verified FieldInspection record directly against an inventoried tree.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdHocModal(false)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-[#55645c] hover:bg-[#f1f6f1]"
              >
                Close
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                adHocMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#1d2924]">Mapped Tree</label>
                <select
                  required
                  value={adHocTreeId}
                  onChange={(e) => setAdHocTreeId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                >
                  <option value="">Select tree...</option>
                  {(treesLookupQuery.data ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.external_tree_id ?? t.id.slice(0, 8)} — {t.species_common ?? "Unknown"} ({t.ward_name ?? "Ward N/A"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1d2924]">Trunk Condition</label>
                  <select
                    value={adHocTrunk}
                    onChange={(e) => setAdHocTrunk(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                  >
                    <option value="sound">Sound</option>
                    <option value="minor_cavity">Minor Cavity</option>
                    <option value="crack_or_decay">Crack or Decay</option>
                    <option value="severe_structural_defect">Severe Structural Defect</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1d2924]">Root Zone</label>
                  <select
                    value={adHocRoot}
                    onChange={(e) => setAdHocRoot(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                  >
                    <option value="stable">Stable</option>
                    <option value="compacted_or_paved">Compacted / Paved</option>
                    <option value="girdled_or_damaged">Girdled / Damaged</option>
                    <option value="heaving_or_exposed">Heaving / Exposed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1d2924]">Dieback (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={adHocDieback}
                    onChange={(e) => setAdHocDieback(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1d2924]">Lean (°)</label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    step="0.5"
                    value={adHocLean}
                    onChange={(e) => setAdHocLean(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1d2924]">Target Occupancy</label>
                <select
                  value={adHocTarget}
                  onChange={(e) => setAdHocTarget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                  <option value="critical_corridor">Critical Corridor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1d2924]">Inspection Notes</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={adHocNotes}
                  onChange={(e) => setAdHocNotes(e.target.value)}
                  placeholder="Describe structural observations, target exposure, and field context..."
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm"
                />
              </div>

              {adHocMutation.error && (
                <p className="text-xs text-red-700">{adHocMutation.error.message}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdHocModal(false)}
                  className="rounded-lg border border-[#dce3dc] px-4 py-2 text-xs font-semibold text-[#1d2924]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adHocMutation.isPending}
                  className="rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-50"
                >
                  {adHocMutation.isPending ? "Saving..." : "Submit Inspection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
