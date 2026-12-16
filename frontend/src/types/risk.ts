export interface RiskQueueItem {
  id: string;
  assessment_reference: string;
  inspection_id: string;
  tree_id: string;
  external_tree_id: string | null;
  species_common: string | null;
  report_id: string | null;
  case_reference: string | null;
  locality: string | null;
  inspector_name: string | null;
  assessor_name: string | null;
  assessment_status: string;
  review_status: string;
  methodology_version: string;
  composite_risk_score: number | null;
  risk_tier: string;
  submitted_at: string;
}

export interface RiskDashboardResponse {
  kpis: {
    pending_assessments: number;
    in_progress: number;
    awaiting_review: number;
    completed: number;
    very_high_or_critical: number;
    high_classification: number;
    medium_or_moderate: number;
    reassessment_required: number;
  };
  items: RiskQueueItem[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  available_filters: {
    localities: string[];
    tiers: string[];
  };
}

export interface RiskCalculationResult {
  assessment_id?: string;
  assessment_reference?: string;
  risk_assessment_id?: string;
  inspection_id?: string;
  tree_id?: string;
  methodology_version: string;
  formula?: string;
  input_snapshot?: Record<string, unknown>;
  components?: Record<string, number>;
  failure_likelihood_score: number;
  impact_severity_score: number;
  target_rating_score: number;
  composite_risk_score: number;
  risk_tier: string;
  classification_rule?: string;
  requires_manual_review?: boolean;
  recommended_action: string;
  explanation?: string;
  calculated_at?: string;
}

export interface RiskAssessmentHistoryItem {
  id: string;
  assessment_reference: string;
  inspection_id: string;
  methodology_version: string;
  assessment_status: string;
  review_status: string;
  composite_risk_score: number | null;
  risk_tier: string;
  input_snapshot: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
}

export interface RiskAssessmentDetailResponse {
  assessment: {
    id: string;
    assessment_reference: string;
    risk_assessment_id: string | null;
    assessment_status: string;
    review_status: string;
    assessor_name: string | null;
    reviewer_name: string | null;
    review_notes: string | null;
    reviewed_at: string | null;
    methodology_version: string;
    composite_risk_score: number | null;
    risk_tier: string;
    recommended_action: string;
    explanation_text: string;
    input_snapshot: Record<string, unknown>;
    calculation_result: RiskCalculationResult;
    created_at: string;
  } | null;
  inspection: {
    id: string;
    task_id: string | null;
    task_reference: string | null;
    report_id: string | null;
    case_reference: string | null;
    inspector_name: string | null;
    inspected_at: string;
    trunk_condition: string;
    root_zone_condition: string;
    canopy_dieback_pct: number;
    lean_angle_deg: number;
    pest_or_disease_signs: boolean;
    target_occupancy: string;
    inspection_notes: string;
    evidence_items: Array<{
      id: string;
      category: string;
      url: string;
      caption?: string | null;
      captured_at?: string;
    }>;
  };
  tree: {
    id: string;
    external_tree_id: string | null;
    species_common: string | null;
    species_scientific: string | null;
    ward_name: string | null;
    locality: string | null;
    latitude: number;
    longitude: number;
    height_m: number | null;
    girth_cm: number | null;
    health_status: string | null;
  } | null;
  history: RiskAssessmentHistoryItem[];
  audit_logs: Array<{
    id: string;
    action: string;
    entity_type: string;
    details: Record<string, unknown> | null;
    created_at: string;
  }>;
  safety_disclaimer: string;
}

export interface RiskCalculateInput {
  methodology_version: string;
  trunk_condition?: string;
  root_zone_condition?: string;
  canopy_dieback_pct?: number;
  lean_angle_deg?: number;
  pest_or_disease_signs?: boolean;
  target_occupancy?: string;
  height_factor?: number | null;
  parts_likely_to_fail_rating?: number | null;
  probability_of_failure_rating?: number | null;
  target_hazard_factor?: number | null;
}
