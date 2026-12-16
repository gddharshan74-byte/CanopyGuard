export type AccessScope = "full" | "inspector" | "maintenance" | "researcher" | "public";

export type DateRangePreset = "all" | "7d" | "30d" | "90d" | "1y";

export interface DashboardFilterParams {
  locality: string;
  dateRange: DateRangePreset;
  includeSimulated: boolean;
}

export interface OverviewResponse {
  access_scope: AccessScope;
  filters_applied: {
    locality: string;
    date_range: string;
    start_date: string | null;
    end_date: string | null;
    include_simulated: boolean;
  };
  available_localities: string[];
  dataset_meta: {
    active_release_name: string | null;
    version: string | null;
    provenance_type: string | null;
    source_authority: string | null;
    source_date: string | null;
    is_simulated: boolean;
    total_releases: number;
  };
  last_updated_at: string | null;
  kpis: {
    total_trees: number;
    official_trees: number;
    simulated_trees: number;
    trees_with_health_records: number;
    citizen_reports_received: number;
    pending_inspections: number | null;
    high_priority_risk_assessments: number | null;
    open_work_orders: number | null;
    verified_interventions: number;
  };
  ward_breakdown: Array<{ ward: string; trees: number }>;
}

export interface SpeciesAnalyticsResponse {
  species: Array<{
    species_name: string;
    species_common: string | null;
    species_scientific: string | null;
    count: number;
    native_status: "Native" | "Non-native" | "Unverified taxonomy";
  }>;
  distinct_species_count: number;
  metadata: {
    source: string;
    observation_date: string | null;
    locality: string;
  };
}

export interface HealthDistributionResponse {
  distribution: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  recorded_count: number;
  missing_count: number;
  total_count: number;
  metadata: {
    source: string;
    observation_date: string | null;
    locality: string;
  };
}

export interface TreePopulationResponse {
  observations_over_time: Array<{
    period: string;
    tree_records: number;
    field_inspections: number;
  }>;
  crown_density_distribution: Array<{
    bin_label: string;
    count: number;
  }>;
  crown_measured_count: number;
  ward_comparison: Array<{
    ward: string;
    official_trees: number;
    simulated_trees: number;
    total_trees: number;
    with_health_records: number;
  }>;
  native_distribution: {
    verified_taxonomy_count: number;
    native_count: number;
    non_native_count: number;
    unverified_count: number;
    breakdown: Array<{
      category: string;
      native: number;
      non_native: number;
      unverified: number;
    }>;
  };
  metadata: {
    source: string;
    observation_date: string | null;
    total_records: number;
    locality: string;
  };
}

export interface ReportRecordItem {
  id: string;
  reference_code: string;
  tree_id: string | null;
  external_tree_id: string | null;
  category: string;
  description: string;
  locality: string;
  latitude: number;
  longitude: number;
  created_at: string;
  status: string;
  priority: string;
  is_overdue: boolean;
}

export interface ReportsAnalyticsResponse {
  restricted: boolean;
  restriction_reason?: string;
  summary: {
    total: number;
    new_reports: number;
    awaiting_review: number;
    assigned: number;
    requiring_inspection: number;
    resolved_cases: number;
    overdue_reports: number;
    overdue_threshold_days: number;
  };
  items: ReportRecordItem[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
}

export interface InspectionsAnalyticsResponse {
  restricted: boolean;
  restriction_reason?: string;
  summary: {
    pending_inspections: number;
    completed_inspections: number;
    reinspection_required: number;
    inspections_with_risk_assessment: number;
    completeness_pct: number | null;
  } | null;
  hazard_classifications: Array<{
    tier: string;
    key: string;
    count: number;
  }>;
  recent_inspections: Array<{
    id: string;
    tree_id: string;
    external_tree_id: string | null;
    ward_name: string | null;
    trunk_condition: string;
    root_zone_condition: string;
    risk_tier: string | null;
    composite_risk_score: number | null;
    inspected_at: string;
  }>;
  concept_note: string;
}

export interface MaintenanceAnalyticsResponse {
  restricted: boolean;
  restriction_reason?: string;
  summary: {
    open: number;
    assigned: number;
    in_progress: number;
    awaiting_verification: number;
    verified: number;
    rejected: number;
    overdue_threshold_days: number;
  } | null;
  progress_chart: Array<{
    stage: string;
    status_key: string;
    count: number;
  }>;
  overdue_tasks: Array<{
    id: string;
    title: string;
    action_type: string;
    status: string;
    tree_id: string;
    external_tree_id: string | null;
    ward_name: string;
    created_at: string;
    days_open: number;
  }>;
  recent_work_orders?: Array<{
    id: string;
    title: string;
    action_type: string;
    status: string;
    tree_id: string;
    external_tree_id: string | null;
    ward_name: string;
    created_at: string;
  }>;
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
}

export interface EnvironmentalAttentionResponse {
  localities: Array<{
    locality: string;
    tree_count: number;
    distinct_species: number;
    avg_canopy_diameter_m: number | null;
    lst_celsius: number | null;
    air_quality_status: string;
    lst_status: string;
    green_space_access_status: string;
    data_coverage: string;
    active_layers: number;
    total_layers: number;
    observation_date: string | null;
    classification: string;
    attention_signals: string[];
    data_gaps: string[];
    is_simulated: boolean;
    greenpulse_assessment_id: string | null;
  }>;
  methodology_note: string;
}

export interface ActivityTimelineResponse {
  access_scope: AccessScope;
  staff_visibility: boolean;
  events: Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    details: Record<string, unknown>;
    actor_name: string | null;
    actor_role: string | null;
    created_at: string;
  }>;
}

export interface MapPreviewResponse {
  access_scope: AccessScope;
  trees: GeoJSON.FeatureCollection;
  reports: GeoJSON.FeatureCollection;
  inspections: GeoJSON.FeatureCollection;
}
