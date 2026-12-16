export type InspectionEvidenceCategory =
  | "overall"
  | "trunk"
  | "crown"
  | "root_zone"
  | "defects"
  | "target"
  | "additional";

export interface InspectionEvidenceItem {
  id: string;
  category: InspectionEvidenceCategory;
  url: string;
  caption?: string | null;
  captured_at: string;
  uploader_id?: string | null;
  uploader_name?: string | null;
  verification_status: string;
}

export interface InspectionTreeSnapshot {
  id: string;
  external_tree_id: string | null;
  species_common: string | null;
  species_scientific: string | null;
  ward_name: string | null;
  locality?: string | null;
  latitude: number;
  longitude: number;
  height_m: number | null;
  girth_cm: number | null;
  canopy_diameter_m?: number | null;
  health_status?: string | null;
}

export interface InspectionRiskSummary {
  id: string;
  failure_likelihood_score?: number;
  impact_severity_score?: number;
  target_rating_score?: number;
  composite_risk_score: number;
  risk_tier: string;
  recommended_action: string;
  methodology_version?: string;
  factor_breakdown?: Record<string, unknown>;
}

export type ObservationFlag = "yes" | "no" | "not_observed" | "unable_to_determine";

export interface InspectionDraftValues {
  // Section 1 — Tree Identification
  tree_identity_confirmed?: boolean;
  species_verification_status?: "confirmed" | "needs_botanist_review" | "unable_to_determine";
  // Measurements (optional physical observations; never overwrite original census)
  height_m?: number | null;
  girth_cm?: number | null;
  canopy_diameter_m?: number | null;
  measurement_method?: "clinometer_tape" | "laser_rangefinder" | "visual_estimate" | "not_measured";
  // Section 2 — Trunk
  trunk_condition?: "sound" | "minor_cavity" | "crack_or_decay" | "severe_structural_defect";
  bark_condition?: "intact" | "peeling" | "girdled" | "mechanical_damage";
  trunk_cracks?: ObservationFlag;
  trunk_cavities?: ObservationFlag;
  trunk_fungal_growth?: ObservationFlag;
  trunk_decay?: ObservationFlag;
  lean_angle_deg?: number | null;
  // Section 3 — Crown / Foliage
  canopy_dieback_pct?: number | null;
  crown_density?: "dense" | "moderate" | "sparse" | "severely_thinned";
  dead_branches?: ObservationFlag;
  broken_branches?: ObservationFlag;
  pest_or_disease_signs?: boolean;
  crown_asymmetry?: boolean;
  // Section 4 — Root zone
  root_zone_condition?: "stable" | "compacted_or_paved" | "girdled_or_damaged" | "heaving_or_exposed";
  exposed_roots?: ObservationFlag;
  construction_root_damage?: ObservationFlag;
  waterlogging_observed?: ObservationFlag;
  soil_erosion_or_ponding?: boolean;
  // Section 5 & 6 — Stability & Surrounding environment
  root_plate_movement?: ObservationFlag;
  potentially_failing_parts?: "none_observed" | "small_branches" | "large_limbs" | "trunk" | "root_plate";
  road_proximity?: ObservationFlag;
  pedestrian_area?: ObservationFlag;
  overhead_infrastructure?: ObservationFlag;
  nearby_construction?: ObservationFlag;
  target_occupancy?: "low" | "moderate" | "high" | "critical_corridor";
  // Notes & recommendation
  inspection_notes?: string;
  inspection_limitations?: string;
  recommended_follow_up?: string;
  declaration_confirmed?: boolean;
}

export interface InspectionDetailRecord {
  record_type: "inspection_task" | "field_inspection";
  id: string;
  task_reference?: string;
  status: string;
  inspection_type?: string;
  jurisdiction?: string | null;
  instructions?: string | null;
  due_at?: string | null;
  accepted_at?: string | null;
  started_at?: string | null;
  submitted_at?: string | null;
  inspected_at?: string | null;
  inspector_id?: string | null;
  inspector_name?: string | null;
  report_id?: string | null;
  case_reference?: string | null;
  tree_id?: string | null;
  tree?: InspectionTreeSnapshot | null;
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  gps_accuracy_m?: number | null;
  gps_discrepancy_m?: number | null;
  gps_discrepancy_reason?: string | null;
  gps_discrepancy_threshold_m?: number;
  draft_data?: InspectionDraftValues;
  evidence_items?: InspectionEvidenceItem[];
  field_inspection_id?: string | null;
  // Populated when record_type === "field_inspection"
  trunk_condition?: string;
  root_zone_condition?: string;
  canopy_dieback_pct?: number;
  lean_angle_deg?: number;
  pest_or_disease_signs?: boolean;
  target_occupancy?: string;
  inspection_notes?: string;
  risk_assessment?: InspectionRiskSummary | null;
}

export interface InspectionTaskListItem {
  id: string;
  task_reference: string;
  report_id: string | null;
  case_reference: string | null;
  tree_id: string | null;
  external_tree_id: string | null;
  species_common: string | null;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  inspector_id: string | null;
  inspector_name: string | null;
  inspection_type: string;
  status: string;
  priority: string;
  due_at: string | null;
  field_inspection_id: string | null;
  created_at: string;
}

export interface InspectionDashboardResponse {
  summary: {
    assigned: number;
    pending_acceptance: number;
    scheduled: number;
    in_progress: number;
    completed: number;
    awaiting_risk_assessment: number;
    returned: number;
  };
  tasks: InspectionTaskListItem[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  available_filters: {
    localities: string[];
    statuses: string[];
  };
  map_features: {
    type: "FeatureCollection";
    features: Array<{
      type: "Feature";
      geometry: { type: "Point"; coordinates: [number, number] };
      properties: {
        task_id: string;
        task_reference: string;
        status: string;
        priority: string;
        tree_id: string | null;
        external_tree_id: string | null;
        species_common: string | null;
        locality: string | null;
      };
    }>;
  };
}

export interface InspectionRiskReadiness {
  inspection_id: string;
  field_inspection_id: string | null;
  ready_for_assessment: boolean;
  missing_fields: string[];
  handoff_url: string | null;
  inputs_preview: Record<string, unknown>;
}

export interface InspectionHistoryEvent {
  id: string;
  action: string;
  entity_type: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface InspectionSubmitInput {
  idempotency_key: string;
  declaration_confirmed: boolean;
  tree_id?: string | null;
  trunk_condition: "sound" | "minor_cavity" | "crack_or_decay" | "severe_structural_defect";
  root_zone_condition: "stable" | "compacted_or_paved" | "girdled_or_damaged" | "heaving_or_exposed";
  canopy_dieback_pct: number;
  lean_angle_deg: number;
  pest_or_disease_signs: boolean;
  target_occupancy: "low" | "moderate" | "high" | "critical_corridor";
  inspection_notes: string;
  height_m?: number | null;
  girth_cm?: number | null;
  canopy_diameter_m?: number | null;
  draft_data?: Record<string, unknown>;
}
