export interface CaseListItem {
  id: string;
  reference_code: string;
  tree_id: string | null;
  external_tree_id: string | null;
  category: string;
  ward_name: string | null;
  latitude: number;
  longitude: number;
  public_status: string;
  internal_status: string;
  operational_priority: string;
  priority_score: number;
  priority_reasons: string[];
  has_evidence: boolean;
  assigned_inspector_id: string | null;
  assigned_inspector_name: string | null;
  assigned_officer_id: string | null;
  assigned_officer_name: string | null;
  next_action: string;
  is_overdue: boolean;
  age_days: number;
  created_at: string;
  updated_at: string;
}

export interface CaseQueueResponse {
  items: CaseListItem[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  available_filters: {
    localities: string[];
    categories: string[];
    statuses: string[];
    officers: Array<{ id: string; name: string }>;
    tab_counts: Record<string, number>;
  };
}

export interface CaseAnalyticsOverview {
  newly_submitted: number;
  awaiting_review: number;
  awaiting_inspection: number;
  inspection_in_progress: number;
  awaiting_risk_review: number;
  action_required: number;
  overdue_cases: number;
  verified_and_closed: number;
  overdue_threshold_days: number;
  tab_counts: Record<string, number>;
}

export interface CaseNoteItem {
  id: string;
  author_name: string | null;
  author_role: string | null;
  note_type: string;
  content: string;
  is_private: boolean;
  created_at: string;
}

export interface DuplicateCandidate {
  report_id: string;
  reference_code: string;
  category: string;
  status: string;
  ward_name: string | null;
  distance_m: number;
  match_score: number;
  reasons: string[];
  created_at: string;
}

export interface NearbyTreeCandidate {
  tree_id: string;
  external_tree_id: string | null;
  species_common: string | null;
  species_scientific: string | null;
  ward_name: string | null;
  locality: string | null;
  distance_m: number;
  latitude: number;
  longitude: number;
}

export interface CaseDetail {
  id: string;
  reference_code: string;
  tree_id: string | null;
  external_tree_id: string | null;
  tree_species_common: string | null;
  tree_species_scientific: string | null;
  tree_ward: string | null;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  ward_name: string | null;
  evidence_urls: string[];
  public_status: string;
  internal_status: string;
  allowed_next_statuses: string[];
  operational_priority: string;
  priority_score: number;
  priority_reasons: string[];
  priority_disclaimer: string;
  assigned_officer_name: string | null;
  duplicate_of_report_id: string | null;
  related_report_ids: string[];
  info_request_message: string | null;
  decision_outcome: string | null;
  approved_intervention: string | null;
  decision_reasoning: string | null;
  responsible_team: string | null;
  decision_at: string | null;
  age_days: number;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
  notes: CaseNoteItem[];
  duplicate_candidates: DuplicateCandidate[];
  nearby_trees: NearbyTreeCandidate[];
  inspection_tasks: Array<{
    id: string;
    task_reference: string;
    status: string;
    inspection_type: string;
    inspector_id: string | null;
    inspector_name: string | null;
    due_at: string | null;
    jurisdiction: string | null;
    instructions: string | null;
    field_inspection_id: string | null;
    created_at: string;
  }>;
  inspections: Array<{
    id: string;
    trunk_condition: string;
    root_zone_condition: string;
    canopy_dieback_pct: number;
    lean_angle_deg: number;
    target_occupancy: string;
    inspection_notes: string;
    inspected_at: string;
  }>;
  risk_assessments: Array<{
    id: string;
    inspection_id: string;
    composite_risk_score: number;
    risk_tier: string;
    recommended_action: string;
    methodology_version: string;
    created_at: string;
  }>;
  work_orders: Array<{
    id: string;
    title: string;
    action_type: string;
    status: string;
    created_at: string;
    verified_at: string | null;
  }>;
}

export interface CaseActivityItem {
  id: string;
  action: string;
  actor_name: string | null;
  actor_role: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface InspectorOption {
  id: string;
  full_name: string;
  role: string;
  ward_scope: string | null;
}

export interface CaseQueryParams {
  tab?: string;
  locality?: string;
  category?: string;
  status_filter?: string;
  assigned_officer_id?: string;
  priority?: string;
  overdue_only?: boolean;
  q?: string;
  sort_by?: string;
  sort_dir?: "asc" | "desc";
  page?: number;
  page_size?: number;
}
