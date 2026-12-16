"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Search, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { RiskKPIGrid } from "@/components/risk/RiskKPIGrid";
import { AssessmentQueue } from "@/components/risk/AssessmentQueue";
import { SafetyDisclaimerBanner } from "@/components/risk/SafetyDisclaimerBanner";
import {
  CardSkeleton,
  SectionErrorState,
  SectionRestrictedState,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { riskService } from "@/services/riskService";

function RiskAssessmentsDashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { token, userRole } = useAuthSession();

  const initialInspectionId = searchParams.get("inspectionId") ?? "";
  const initialTier = searchParams.get("tier") ?? "";
  const initialTreeId = searchParams.get("treeId") ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [locality, setLocality] = useState("");
  const [tier, setTier] = useState(initialTier);
  const [reviewStatus, setReviewStatus] = useState("");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [activeKpiKey, setActiveKpiKey] = useState("");
  const [sortBy, setSortBy] = useState<
    "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference"
  >("submitted_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const normalizedRole = (userRole ?? "").toLowerCase();
  const isAuthorised =
    !token || ["inspector", "coordinator", "admin"].includes(normalizedRole);

  const dashboardQuery = useQuery({
    queryKey: [
      "risk-dashboard",
      locality,
      tier,
      reviewStatus,
      pendingOnly,
      initialInspectionId,
      initialTreeId,
      searchInput,
      sortBy,
      sortDir,
      page,
    ],
    queryFn: () =>
      riskService.getDashboard({
        locality: locality || undefined,
        tier: tier || undefined,
        review_status: reviewStatus || undefined,
        pending_only: pendingOnly,
        inspection_id: initialInspectionId || undefined,
        tree_id: initialTreeId || undefined,
        q: searchInput.trim() || undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        page_size: 12,
      }),
    enabled: Boolean(token && isAuthorised),
  });

  const handleSortChange = (
    col: "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference"
  ) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
    setPage(1);
  };

  const localities = useMemo(
    () => dashboardQuery.data?.available_filters.localities ?? [],
    [dashboardQuery.data]
  );

  return (
    <AppShell
      breadcrumbs={[
        { label: "CanopyGuard", href: "/app/overview" },
        { label: "Tree Risk Assessment" },
      ]}
    >
      <div className="space-y-6 pb-10">
        <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2e6f40]">
                CANOPYGUARD / STRUCTURAL RISK ENGINE
              </p>
              <h1 className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]">
                Tree Risk Assessment
              </h1>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#55645c]">
                Review field inspection findings, calculate documented tree-risk scores and
                coordinate appropriate professional action.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {(initialInspectionId || initialTreeId || tier || locality || reviewStatus || pendingOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setLocality("");
                    setTier("");
                    setReviewStatus("");
                    setPendingOnly(false);
                    setActiveKpiKey("");
                    setSearchInput("");
                    setPage(1);
                    if (initialInspectionId || initialTreeId || initialTier) {
                      router.push("/app/risk-assessments");
                    }
                  }}
                  className="rounded-lg border border-[#dce3dc] px-3.5 py-2 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
                >
                  Clear Filters
                </button>
              )}

              {token && isAuthorised && (
                <button
                  type="button"
                  onClick={() => dashboardQuery.refetch()}
                  disabled={dashboardQuery.isFetching}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${dashboardQuery.isFetching ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Refresh Queue
                </button>
              )}
            </div>
          </div>

          {token && isAuthorised && (
            <div className="mt-6 pt-5 border-t border-[#dce3dc] grid gap-4 sm:grid-cols-4 items-end">
              <div>
                <label
                  htmlFor="risk-search"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Search ref / Tree ID / Case
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b7b72]"
                    aria-hidden="true"
                  />
                  <input
                    id="risk-search"
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setPage(1);
                    }}
                    placeholder="RA-..., Tree ID, Case ref"
                    className="w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] pl-9 pr-3 py-2 text-sm text-[#1d2924]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="risk-locality"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Locality / Ward
                </label>
                <select
                  id="risk-locality"
                  value={locality}
                  onChange={(e) => {
                    setLocality(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm text-[#1d2924]"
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
                  htmlFor="risk-tier"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
                >
                  Classification
                </label>
                <select
                  id="risk-tier"
                  value={tier}
                  onChange={(e) => {
                    setTier(e.target.value);
                    setActiveKpiKey("");
                    setPage(1);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-sm text-[#1d2924]"
                >
                  <option value="">All classifications</option>
                  <option value="critical">Critical / Very High</option>
                  <option value="high">High</option>
                  <option value="moderate">Moderate / Medium</option>
                  <option value="low">Low</option>
                  <option value="manual_classification_review">Requires Manual Review</option>
                  <option value="not_assessed">Not Assessed</option>
                </select>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 py-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1d2924] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pendingOnly}
                    onChange={(e) => {
                      setPendingOnly(e.target.checked);
                      setActiveKpiKey("");
                      setPage(1);
                    }}
                    className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
                  />
                  Pending calculation only
                </label>
              </div>
            </div>
          )}
        </section>

        <SafetyDisclaimerBanner />

        {!token ? (
          <section className="rounded-2xl border border-[#dce3dc] bg-white p-6 text-center space-y-3">
            <ShieldAlert className="mx-auto h-8 w-8 text-[#2e6f40]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#0e2219]">Authorised Access Required</h2>
            <p className="mx-auto max-w-md text-sm text-[#55645c]">
              Sign in with an Inspector, Coordinator, or Administrator account to run and review
              documented structural risk assessments.
            </p>
            <Link
              href="/login"
              className="inline-flex rounded-lg bg-[#143d2c] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1b5039]"
            >
              Sign in
            </Link>
          </section>
        ) : !isAuthorised ? (
          <SectionRestrictedState reason="Structural tree-risk assessments and officer review queues are restricted to authorised inspectors, coordinators, and administrators." />
        ) : dashboardQuery.error ? (
          <SectionErrorState
            message={dashboardQuery.error.message}
            onRetry={() => dashboardQuery.refetch()}
          />
        ) : (
          <>
            <RiskKPIGrid
              kpis={dashboardQuery.data?.kpis}
              isLoading={dashboardQuery.isLoading}
              activeFilterKey={activeKpiKey}
              onSelectFilter={(next) => {
                setActiveKpiKey(next.key);
                setTier(next.tier ?? "");
                setReviewStatus(next.reviewStatus ?? "");
                setPendingOnly(Boolean(next.pendingOnly));
                setPage(1);
              }}
            />

            {initialInspectionId && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#b8d4bc] bg-[#f1f6f1] px-4 py-3 text-xs text-[#143d2c]">
                <span>
                  Filtered to submitted field inspection{" "}
                  <strong className="font-mono">{initialInspectionId.slice(0, 8)}...</strong>
                </span>
                <Link
                  href={`/app/risk-assessments/${initialInspectionId}`}
                  className="rounded-lg bg-[#143d2c] px-3 py-1.5 font-semibold text-white hover:bg-[#1b5039]"
                >
                  Open Assessment Workspace Directly
                </Link>
              </div>
            )}

            <AssessmentQueue
              items={dashboardQuery.data?.items ?? []}
              isLoading={dashboardQuery.isLoading}
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              page={dashboardQuery.data?.pagination.page ?? 1}
              totalPages={dashboardQuery.data?.pagination.total_pages ?? 1}
              totalItems={dashboardQuery.data?.pagination.total_items ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function RiskAssessmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6 space-y-4">
          <CardSkeleton heightClass="h-36" />
          <CardSkeleton heightClass="h-44" />
        </div>
      }
    >
      <RiskAssessmentsDashboardContent />
    </Suspense>
  );
}
