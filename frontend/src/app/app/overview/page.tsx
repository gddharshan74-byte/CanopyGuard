"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell, type ShellNotification } from "@/components/AppShell";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KPIGrid } from "@/components/dashboard/KPIGrid";
import { TreePopulationCharts } from "@/components/dashboard/TreePopulationCharts";
import { ReportsOverview } from "@/components/dashboard/ReportsOverview";
import { InspectionOverview } from "@/components/dashboard/InspectionOverview";
import { MaintenanceOverview } from "@/components/dashboard/MaintenanceOverview";
import { EnvironmentalAttention } from "@/components/dashboard/EnvironmentalAttention";
import { ActivityTimeline } from "@/components/dashboard/ActivityTimeline";
import { CardSkeleton } from "@/components/dashboard/DashboardShared";
import { analyticsService } from "@/services/analyticsService";
import { useAuthSession } from "@/lib/auth";
import type { DashboardFilterParams, DateRangePreset } from "@/types/dashboard";

const TreeMapPreview = dynamic(
  () => import("@/components/dashboard/TreeMapPreview").then((m) => m.TreeMapPreview),
  {
    ssr: false,
    loading: () => <CardSkeleton heightClass="h-[440px]" />,
  }
);

export default function CommandCentrePage() {
  const queryClient = useQueryClient();
  const { userRole } = useAuthSession();

  const [locality, setLocality] = useState<string>("all");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [includeSimulated, setIncludeSimulated] = useState<boolean>(true);
  const [speciesLimit, setSpeciesLimit] = useState<number>(10);

  // Reports table state
  const [reportStatus, setReportStatus] = useState<string>("all");
  const [reportPriority, setReportPriority] = useState<string>("all");
  const [reportSearch, setReportSearch] = useState<string>("");
  const [reportSortBy, setReportSortBy] = useState<string>("created_at");
  const [reportSortDir, setReportSortDir] = useState<"asc" | "desc">("desc");
  const [reportPage, setReportPage] = useState<number>(1);

  // Maintenance overdue pagination
  const [maintPage, setMaintPage] = useState<number>(1);

  const filters: DashboardFilterParams = useMemo(
    () => ({ locality, dateRange, includeSimulated }),
    [locality, dateRange, includeSimulated]
  );

  const authKey = userRole ?? "public";

  const overviewQuery = useQuery({
    queryKey: ["cc-overview", authKey, filters],
    queryFn: () => analyticsService.getOverview(filters),
  });

  const mapPreviewQuery = useQuery({
    queryKey: ["cc-map-preview", authKey, locality, includeSimulated],
    queryFn: () => analyticsService.getMapPreview(filters),
  });

  const speciesQuery = useQuery({
    queryKey: ["cc-species", locality, includeSimulated, speciesLimit],
    queryFn: () => analyticsService.getSpecies(filters, speciesLimit),
  });

  const healthQuery = useQuery({
    queryKey: ["cc-health", locality, includeSimulated],
    queryFn: () => analyticsService.getHealthDistribution(filters),
  });

  const populationQuery = useQuery({
    queryKey: ["cc-population", filters],
    queryFn: () => analyticsService.getTreePopulation(filters),
  });

  const reportsQuery = useQuery({
    queryKey: [
      "cc-reports",
      authKey,
      filters,
      reportStatus,
      reportPriority,
      reportSearch,
      reportSortBy,
      reportSortDir,
      reportPage,
    ],
    queryFn: () =>
      analyticsService.getReports(filters, {
        status: reportStatus,
        priority: reportPriority,
        search: reportSearch,
        sortBy: reportSortBy,
        sortDir: reportSortDir,
        page: reportPage,
        pageSize: 8,
      }),
  });

  const inspectionsQuery = useQuery({
    queryKey: ["cc-inspections", authKey, filters],
    queryFn: () => analyticsService.getInspections(filters),
  });

  const maintenanceQuery = useQuery({
    queryKey: ["cc-maintenance", authKey, filters, maintPage],
    queryFn: () => analyticsService.getMaintenance(filters, maintPage, 5),
  });

  const envAttentionQuery = useQuery({
    queryKey: ["cc-env-attention", locality, includeSimulated],
    queryFn: () => analyticsService.getEnvironmentalAttention(filters),
  });

  const activitiesQuery = useQuery({
    queryKey: ["cc-activities", authKey, locality, dateRange],
    queryFn: () => analyticsService.getActivities(filters, 15),
  });

  const isAnyFetching =
    overviewQuery.isFetching ||
    mapPreviewQuery.isFetching ||
    speciesQuery.isFetching ||
    healthQuery.isFetching ||
    populationQuery.isFetching ||
    reportsQuery.isFetching ||
    inspectionsQuery.isFetching ||
    maintenanceQuery.isFetching ||
    envAttentionQuery.isFetching ||
    activitiesQuery.isFetching;

  function handleRefreshAll() {
    queryClient.invalidateQueries({ queryKey: ["cc-overview"] });
    queryClient.invalidateQueries({ queryKey: ["cc-map-preview"] });
    queryClient.invalidateQueries({ queryKey: ["cc-species"] });
    queryClient.invalidateQueries({ queryKey: ["cc-health"] });
    queryClient.invalidateQueries({ queryKey: ["cc-population"] });
    queryClient.invalidateQueries({ queryKey: ["cc-reports"] });
    queryClient.invalidateQueries({ queryKey: ["cc-inspections"] });
    queryClient.invalidateQueries({ queryKey: ["cc-maintenance"] });
    queryClient.invalidateQueries({ queryKey: ["cc-env-attention"] });
    queryClient.invalidateQueries({ queryKey: ["cc-activities"] });
  }

  function handleLocalityChange(val: string) {
    setLocality(val);
    setReportPage(1);
    setMaintPage(1);
  }

  function handleDateRangeChange(val: DateRangePreset) {
    setDateRange(val);
    setReportPage(1);
    setMaintPage(1);
  }

  function handleSortChange(col: string) {
    if (reportSortBy === col) {
      setReportSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setReportSortBy(col);
      setReportSortDir("asc");
    }
    setReportPage(1);
  }

  // Real DB-derived operational notifications only
  const notifications: ShellNotification[] = useMemo(() => {
    const items: ShellNotification[] = [];
    const ov = overviewQuery.data;
    if (ov?.kpis.pending_inspections && ov.kpis.pending_inspections > 0) {
      items.push({
        id: "pending-inspections",
        title: `${ov.kpis.pending_inspections} report(s) awaiting inspection`,
        detail: "Citizen observations require field verification.",
        href: "/app/reports",
        severity: "warning",
      });
    }
    if (ov?.kpis.high_priority_risk_assessments && ov.kpis.high_priority_risk_assessments > 0) {
      items.push({
        id: "high-risk",
        title: `${ov.kpis.high_priority_risk_assessments} high/critical risk assessment(s)`,
        detail: "Review Bengaluru Forest Manual hazard mitigations.",
        href: "/app/inspections",
        severity: "danger",
      });
    }
    if (reportsQuery.data && !reportsQuery.data.restricted && reportsQuery.data.summary.overdue_reports > 0) {
      items.push({
        id: "overdue-reports",
        title: `${reportsQuery.data.summary.overdue_reports} overdue citizen report(s)`,
        detail: `Open longer than ${reportsQuery.data.summary.overdue_threshold_days} days.`,
        href: "/app/reports",
        severity: "danger",
      });
    }
    if (maintenanceQuery.data && !maintenanceQuery.data.restricted && maintenanceQuery.data.overdue_tasks.length > 0) {
      items.push({
        id: "overdue-work-orders",
        title: `${maintenanceQuery.data.pagination.total_items} overdue maintenance order(s)`,
        detail: "Review open work-order schedule.",
        href: "/app/work-orders",
        severity: "warning",
      });
    }
    return items;
  }, [overviewQuery.data, reportsQuery.data, maintenanceQuery.data]);

  const accessScope = overviewQuery.data?.access_scope ?? "public";
  const isSimulated = overviewQuery.data?.dataset_meta?.is_simulated ?? true;

  return (
    <AppShell
      title="Command Centre"
      hideDefaultHeader
      isSimulatedData={isSimulated}
      notifications={notifications}
      breadcrumbs={[
        { label: "CanopyGuard", href: "/" },
        { label: "Command Centre" },
      ]}
    >
      <div className="space-y-8">
        <DashboardHeader
          locality={locality}
          onLocalityChange={handleLocalityChange}
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
          includeSimulated={includeSimulated}
          onIncludeSimulatedChange={(val) => {
            setIncludeSimulated(val);
            setReportPage(1);
            setMaintPage(1);
          }}
          overview={overviewQuery.data}
          isFetching={isAnyFetching}
          onRefresh={handleRefreshAll}
        />

        {accessScope === "public" && !overviewQuery.isLoading && (
          <div className="rounded-xl border border-[#2e6f40]/25 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-[#1d2924]">
              Viewing <strong>Public Dashboard Scope</strong>. Private citizen report details,
              internal work-order assignments, and staff audit details are restricted.
            </p>
            <Link
              href="/login"
              className="font-semibold text-[#2e6f40] hover:underline"
            >
              Sign in with operational role →
            </Link>
          </div>
        )}

        <KPIGrid
          overview={overviewQuery.data}
          isLoading={overviewQuery.isLoading}
          error={overviewQuery.error as Error | null}
          onRetry={() => overviewQuery.refetch()}
          locality={locality}
        />

        <TreeMapPreview
          data={mapPreviewQuery.data}
          attentionData={envAttentionQuery.data}
          locality={locality}
          isLoading={mapPreviewQuery.isLoading}
          error={mapPreviewQuery.error as Error | null}
          onRetry={() => mapPreviewQuery.refetch()}
        />

        <TreePopulationCharts
          speciesData={speciesQuery.data}
          healthData={healthQuery.data}
          populationData={populationQuery.data}
          isLoading={
            speciesQuery.isLoading || healthQuery.isLoading || populationQuery.isLoading
          }
          error={
            (speciesQuery.error ||
              healthQuery.error ||
              populationQuery.error) as Error | null
          }
          onRetry={() => {
            speciesQuery.refetch();
            healthQuery.refetch();
            populationQuery.refetch();
          }}
          speciesLimit={speciesLimit}
          onSpeciesLimitChange={setSpeciesLimit}
        />

        <ReportsOverview
          data={reportsQuery.data}
          isLoading={reportsQuery.isLoading}
          error={reportsQuery.error as Error | null}
          onRetry={() => reportsQuery.refetch()}
          statusFilter={reportStatus}
          onStatusFilterChange={(val) => {
            setReportStatus(val);
            setReportPage(1);
          }}
          priorityFilter={reportPriority}
          onPriorityFilterChange={(val) => {
            setReportPriority(val);
            setReportPage(1);
          }}
          searchQuery={reportSearch}
          onSearchQueryChange={(val) => {
            setReportSearch(val);
            setReportPage(1);
          }}
          sortBy={reportSortBy}
          sortDir={reportSortDir}
          onSortChange={handleSortChange}
          page={reportPage}
          onPageChange={setReportPage}
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <InspectionOverview
            data={inspectionsQuery.data}
            isLoading={inspectionsQuery.isLoading}
            error={inspectionsQuery.error as Error | null}
            onRetry={() => inspectionsQuery.refetch()}
          />

          <MaintenanceOverview
            data={maintenanceQuery.data}
            isLoading={maintenanceQuery.isLoading}
            error={maintenanceQuery.error as Error | null}
            onRetry={() => maintenanceQuery.refetch()}
            page={maintPage}
            onPageChange={setMaintPage}
          />
        </div>

        <EnvironmentalAttention
          data={envAttentionQuery.data}
          isLoading={envAttentionQuery.isLoading}
          error={envAttentionQuery.error as Error | null}
          onRetry={() => envAttentionQuery.refetch()}
        />

        <ActivityTimeline
          data={activitiesQuery.data}
          isLoading={activitiesQuery.isLoading}
          error={activitiesQuery.error as Error | null}
          onRetry={() => activitiesQuery.refetch()}
        />
      </div>
    </AppShell>
  );
}
