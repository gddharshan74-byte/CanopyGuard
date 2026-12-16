export interface TreeExplorerItem {
  id: string;
  dataset_release_id: string;
  dataset_name: string | null;
  dataset_version: string | null;
  external_tree_id: string | null;
  species_scientific: string | null;
  species_common: string | null;
  native_status: "Native" | "Non-native" | "Unverified taxonomy";
  ward_name: string | null;
  locality: string | null;
  road_or_park: string | null;
  latitude: number;
  longitude: number;
  height_m: number | null;
  girth_cm: number | null;
  canopy_diameter_m: number | null;
  health_status: string | null;
  provenance_type: string;
  is_simulated: boolean;
  last_observed_at: string | null;
  report_count: number;
  latest_report_status: string | null;
  inspection_count: number;
  latest_risk_tier: string | null;
  work_order_count: number;
  latest_maintenance_status: string | null;
}

export interface DatasetReleaseSummary {
  id: string;
  name: string;
  version: string;
  is_simulated: boolean;
  source_date: string | null;
}

export interface TreeExplorerFiltersMetadata {
  wards: string[];
  localities: string[];
  species: string[];
  health_statuses: string[];
  native_statuses: string[];
  dataset_releases: DatasetReleaseSummary[];
  field_availability: {
    has_height: boolean;
    has_girth: boolean;
    has_canopy: boolean;
    has_health_status: boolean;
    has_crown_density: boolean;
    has_inspections: boolean;
    has_reports: boolean;
    has_work_orders: boolean;
  };
}

export interface TreeExplorerResponse {
  items: TreeExplorerItem[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  available_filters: TreeExplorerFiltersMetadata;
}

export interface TreeCompareResponse {
  trees: TreeExplorerItem[];
  comparable_fields: Array<{
    key: string;
    label: string;
    unit: string | null;
    values: Record<string, string | number | null>;
  }>;
}

export interface TreeDetail {
  id: string;
  dataset_release_id: string;
  external_tree_id: string | null;
  species_scientific: string | null;
  species_common: string | null;
  native_status: string;
  ward_name: string | null;
  locality: string | null;
  road_or_park: string | null;
  latitude: number;
  longitude: number;
  height_m: number | null;
  girth_cm: number | null;
  canopy_diameter_m: number | null;
  health_status: string | null;
  provenance_type: string;
  is_simulated: boolean;
  dataset_name: string | null;
  dataset_version: string | null;
  source_authority: string | null;
  source_date: string | null;
  snapshot_imported_at: string | null;
  verification_status: string;
  raw_attributes: Record<string, unknown> | null;
  summary_counts: {
    snapshots: number;
    observations: number;
    reports: number;
    inspections: number;
    work_orders: number;
  };
}

export interface TreeSnapshot {
  id: string;
  dataset_release_id: string;
  dataset_name: string | null;
  dataset_version: string | null;
  source_feature_id: string | null;
  parsed_attributes: Record<string, unknown>;
  raw_attributes: Record<string, unknown> | null;
  imported_at: string;
}

export interface TreeObservation {
  id: string;
  tree_id: string;
  observer_role: string | null;
  source_type: string;
  observed_at: string;
  height_m: number | null;
  girth_cm: number | null;
  canopy_diameter_m: number | null;
  crown_density: string | null;
  health_status: string | null;
  visible_injuries: string | null;
  notes: string | null;
  evidence_urls: string[] | null;
  verification_status: string;
  created_at: string;
}

export interface TreeObservationCreatePayload {
  height_m?: number | null;
  girth_cm?: number | null;
  canopy_diameter_m?: number | null;
  crown_density?: string | null;
  health_status?: string | null;
  visible_injuries?: string | null;
  notes?: string | null;
  evidence_urls?: string[] | null;
}

export interface TreeReportsResponse {
  restricted_private_details: boolean;
  total_count: number;
  items: Array<{
    id: string;
    reference_code: string;
    category: string;
    status: string;
    priority: string;
    created_at: string;
    has_evidence: boolean;
    description: string | null;
    evidence_urls: string[] | null;
  }>;
}

export interface TreeInspectionsResponse {
  restricted: boolean;
  restriction_reason: string | null;
  total_count: number;
  items: Array<{
    id: string;
    report_id: string | null;
    inspector_role: string | null;
    inspector_name: string | null;
    trunk_condition: string;
    root_zone_condition: string;
    canopy_dieback_pct: number;
    lean_angle_deg: number;
    pest_or_disease_signs: boolean;
    target_occupancy: string;
    inspection_notes: string;
    inspected_at: string;
    risk_assessment: {
      id: string;
      failure_likelihood_score: number;
      impact_severity_score: number;
      target_rating_score: number;
      composite_risk_score: number;
      risk_tier: string;
      recommended_action: string;
      methodology_version: string;
      factor_breakdown: Record<string, number>;
      assessor_name: string | null;
      assessor_role: string | null;
      created_at: string;
    } | null;
  }>;
}

export interface TreeWorkOrdersResponse {
  restricted_details: boolean;
  total_count: number;
  items: Array<{
    id: string;
    report_id: string | null;
    risk_assessment_id: string | null;
    title: string;
    action_type: string;
    status: string;
    instructions: string | null;
    completion_notes: string | null;
    completion_evidence_urls: string[] | null;
    verified_at: string | null;
    created_at: string;
  }>;
}

export interface TreeEnvironmentContext {
  locality: string;
  ward_name: string | null;
  greenpulse_assessment_id: string | null;
  observed_at: string | null;
  canopy_and_vegetation_context: Record<string, unknown>;
  thermal_context: Record<string, unknown>;
  air_quality_context: Record<string, unknown>;
  green_space_access_context: Record<string, unknown>;
  road_proximity_context: Record<string, unknown>;
  data_gaps: string[];
  limitation_notice: string;
}

export interface TreeGalleryResponse {
  items: Array<{
    url: string;
    source_type: string;
    uploader_role: string;
    evidence_type: string;
    verification_status: string;
    uploaded_at: string;
    caption: string | null;
  }>;
}

export interface TreeTimelineEvent {
  event_id: string;
  event_type: string;
  title: string;
  summary: string;
  source_type: string;
  timestamp: string;
  reference_id: string | null;
  link: string | null;
}

export interface TreeHistoryResponse {
  tree_id: string;
  snapshots: TreeSnapshot[];
  events: TreeTimelineEvent[];
  reports: Array<{ id: string; reference_code: string; category: string; status: string; created_at: string }>;
  inspections: Array<{ id: string; trunk_condition: string; risk_tier: string | null; inspected_at: string }>;
  work_orders: Array<{ id: string; title: string; status: string; created_at: string }>;
}

export interface TreeExplorerQueryParams {
  q?: string;
  ward_name?: string;
  locality?: string;
  species?: string;
  native_status?: string;
  health_status?: string;
  has_health?: boolean;
  dataset_release_id?: string;
  include_simulated?: boolean;
  min_height_m?: number;
  max_height_m?: number;
  min_girth_cm?: number;
  max_girth_cm?: number;
  report_status?: string;
  inspection_status?: string;
  maintenance_status?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
  page?: number;
  page_size?: number;
}
