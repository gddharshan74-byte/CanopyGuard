import { apiFetch } from "@/lib/api";
import type {
  ActivityTimelineResponse,
  DashboardFilterParams,
  EnvironmentalAttentionResponse,
  HealthDistributionResponse,
  InspectionsAnalyticsResponse,
  MaintenanceAnalyticsResponse,
  MapPreviewResponse,
  OverviewResponse,
  ReportsAnalyticsResponse,
  SpeciesAnalyticsResponse,
  TreePopulationResponse,
} from "@/types/dashboard";

function buildFilterQuery(filters: Partial<DashboardFilterParams>, extra?: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  if (filters.locality && filters.locality !== "all") {
    params.set("locality", filters.locality);
  }
  if (filters.dateRange) {
    params.set("date_range", filters.dateRange);
  }
  if (filters.includeSimulated !== undefined) {
    params.set("include_simulated", String(filters.includeSimulated));
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== "") {
        params.set(k, String(v));
      }
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const analyticsService = {
  getOverview: (filters: DashboardFilterParams) =>
    apiFetch<OverviewResponse>(`/analytics/overview${buildFilterQuery(filters)}`),

  getSpecies: (filters: DashboardFilterParams, limit = 10) =>
    apiFetch<SpeciesAnalyticsResponse>(
      `/analytics/species${buildFilterQuery(
        { locality: filters.locality, includeSimulated: filters.includeSimulated },
        { limit }
      )}`
    ),

  getHealthDistribution: (filters: DashboardFilterParams) =>
    apiFetch<HealthDistributionResponse>(
      `/analytics/health-distribution${buildFilterQuery({
        locality: filters.locality,
        includeSimulated: filters.includeSimulated,
      })}`
    ),

  getTreePopulation: (filters: DashboardFilterParams) =>
    apiFetch<TreePopulationResponse>(`/analytics/tree-population${buildFilterQuery(filters)}`),

  getReports: (
    filters: DashboardFilterParams,
    tableOpts: {
      status?: string;
      priority?: string;
      search?: string;
      sortBy?: string;
      sortDir?: "asc" | "desc";
      page?: number;
      pageSize?: number;
    }
  ) =>
    apiFetch<ReportsAnalyticsResponse>(
      `/analytics/reports${buildFilterQuery(filters, {
        status: tableOpts.status,
        priority: tableOpts.priority,
        search: tableOpts.search,
        sort_by: tableOpts.sortBy,
        sort_dir: tableOpts.sortDir,
        page: tableOpts.page,
        page_size: tableOpts.pageSize,
      })}`
    ),

  getInspections: (filters: DashboardFilterParams) =>
    apiFetch<InspectionsAnalyticsResponse>(`/analytics/inspections${buildFilterQuery(filters)}`),

  getMaintenance: (filters: DashboardFilterParams, page = 1, pageSize = 5) =>
    apiFetch<MaintenanceAnalyticsResponse>(
      `/analytics/maintenance${buildFilterQuery(filters, { page, page_size: pageSize })}`
    ),

  getEnvironmentalAttention: (filters: DashboardFilterParams) =>
    apiFetch<EnvironmentalAttentionResponse>(
      `/analytics/environmental-attention${buildFilterQuery({
        locality: filters.locality,
        includeSimulated: filters.includeSimulated,
      })}`
    ),

  getActivities: (filters: DashboardFilterParams, limit = 15) =>
    apiFetch<ActivityTimelineResponse>(
      `/analytics/activities${buildFilterQuery(
        { locality: filters.locality, dateRange: filters.dateRange },
        { limit }
      )}`
    ),

  getMapPreview: (filters: DashboardFilterParams) =>
    apiFetch<MapPreviewResponse>(
      `/analytics/map-preview${buildFilterQuery({
        locality: filters.locality,
        includeSimulated: filters.includeSimulated,
      })}`
    ),
};
