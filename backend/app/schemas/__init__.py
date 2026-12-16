from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    role: str = "citizen"
    ward_scope: Optional[str] = None


class UserOut(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    ward_scope: Optional[str] = None

    class Config:
        from_attributes = True


class DatasetReleaseOut(BaseModel):
    id: UUID
    name: str
    version: str
    provenance_type: str
    source_authority: str
    source_date: Optional[str]
    geographic_scope: str
    source_format: str
    archive_sha256: Optional[str]
    record_count: int
    valid_count: int
    duplicate_count: int
    invalid_count: int
    fields_found: Optional[Dict[str, Any]]
    is_simulated: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TreeOut(BaseModel):
    id: UUID
    dataset_release_id: UUID
    external_tree_id: Optional[str]
    species_scientific: Optional[str]
    species_common: Optional[str]
    ward_name: Optional[str]
    locality: Optional[str]
    road_or_park: Optional[str]
    latitude: float
    longitude: float
    height_m: Optional[float]
    girth_cm: Optional[float]
    canopy_diameter_m: Optional[float]
    health_status: Optional[str]
    provenance_type: str
    is_simulated: bool

    class Config:
        from_attributes = True


class CitizenReportCreate(BaseModel):
    tree_id: Optional[UUID] = None
    category: str = Field(min_length=2, max_length=64)
    description: str = Field(min_length=10, max_length=2000)
    latitude: float = Field(ge=12.70, le=13.25)
    longitude: float = Field(ge=77.30, le=77.90)
    ward_name: Optional[str] = None
    evidence_urls: Optional[List[str]] = None


class CitizenReportOut(BaseModel):
    id: UUID
    reference_code: str
    tree_id: Optional[UUID]
    category: str
    description: str
    latitude: float
    longitude: float
    ward_name: Optional[str]
    status: str
    priority: str
    is_simulated: bool
    created_at: datetime

    class Config:
        from_attributes = True


class InspectionCreate(BaseModel):
    tree_id: UUID
    report_id: Optional[UUID] = None
    inspection_notes: str = Field(min_length=5)
    trunk_condition: str
    root_zone_condition: str
    canopy_dieback_pct: float = Field(ge=0.0, le=100.0)
    lean_angle_deg: float = Field(ge=0.0, le=90.0)
    pest_or_disease_signs: bool = False
    target_occupancy: str = "moderate"


class WorkOrderCreate(BaseModel):
    tree_id: UUID
    report_id: Optional[UUID] = None
    risk_assessment_id: Optional[UUID] = None
    title: str = Field(min_length=3, max_length=255)
    action_type: str
    instructions: str = Field(min_length=5)


class WorkOrderVerify(BaseModel):
    completion_notes: Optional[str] = None
    completion_evidence_urls: Optional[List[str]] = None
    approve: bool = True


# --- Page 3: Tree Explorer & Individual Tree Profiles ---

class PaginationOut(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class TreeExplorerItemOut(BaseModel):
    id: UUID
    dataset_release_id: UUID
    dataset_name: Optional[str] = None
    dataset_version: Optional[str] = None
    external_tree_id: Optional[str] = None
    species_scientific: Optional[str] = None
    species_common: Optional[str] = None
    native_status: str
    ward_name: Optional[str] = None
    locality: Optional[str] = None
    road_or_park: Optional[str] = None
    latitude: float
    longitude: float
    height_m: Optional[float] = None
    girth_cm: Optional[float] = None
    canopy_diameter_m: Optional[float] = None
    health_status: Optional[str] = None
    provenance_type: str
    is_simulated: bool
    last_observed_at: Optional[datetime] = None
    report_count: int = 0
    latest_report_status: Optional[str] = None
    inspection_count: int = 0
    latest_risk_tier: Optional[str] = None
    work_order_count: int = 0
    latest_maintenance_status: Optional[str] = None


class DatasetReleaseSummaryOut(BaseModel):
    id: UUID
    name: str
    version: str
    is_simulated: bool
    source_date: Optional[str] = None


class TreeExplorerFiltersOut(BaseModel):
    wards: List[str]
    localities: List[str]
    species: List[str]
    health_statuses: List[str]
    native_statuses: List[str]
    dataset_releases: List[DatasetReleaseSummaryOut]
    field_availability: Dict[str, bool]


class TreeExplorerResponse(BaseModel):
    items: List[TreeExplorerItemOut]
    pagination: PaginationOut
    available_filters: TreeExplorerFiltersOut


class TreeCompareFieldOut(BaseModel):
    key: str
    label: str
    unit: Optional[str] = None
    values: Dict[str, Any]


class TreeCompareResponse(BaseModel):
    trees: List[TreeExplorerItemOut]
    comparable_fields: List[TreeCompareFieldOut]


class TreeDetailOut(TreeOut):
    native_status: str
    dataset_name: Optional[str] = None
    dataset_version: Optional[str] = None
    source_authority: Optional[str] = None
    source_date: Optional[str] = None
    snapshot_imported_at: Optional[datetime] = None
    verification_status: str
    raw_attributes: Optional[Dict[str, Any]] = None
    summary_counts: Dict[str, int]


class TreeSnapshotOut(BaseModel):
    id: UUID
    dataset_release_id: UUID
    dataset_name: Optional[str] = None
    dataset_version: Optional[str] = None
    source_feature_id: Optional[str] = None
    parsed_attributes: Dict[str, Any]
    raw_attributes: Optional[Dict[str, Any]] = None
    imported_at: datetime


class TreeObservationCreate(BaseModel):
    observed_at: Optional[datetime] = None
    height_m: Optional[float] = Field(None, gt=0.0, le=100.0)
    girth_cm: Optional[float] = Field(None, gt=0.0, le=2000.0)
    canopy_diameter_m: Optional[float] = Field(None, gt=0.0, le=100.0)
    crown_density: Optional[str] = Field(None, max_length=64)
    health_status: Optional[str] = Field(None, max_length=64)
    visible_injuries: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = Field(None, max_length=2000)
    evidence_urls: Optional[List[str]] = None


class TreeObservationOut(BaseModel):
    id: UUID
    tree_id: UUID
    observer_role: Optional[str] = None
    source_type: str
    observed_at: datetime
    height_m: Optional[float] = None
    girth_cm: Optional[float] = None
    canopy_diameter_m: Optional[float] = None
    crown_density: Optional[str] = None
    health_status: Optional[str] = None
    visible_injuries: Optional[str] = None
    notes: Optional[str] = None
    evidence_urls: Optional[List[str]] = None
    verification_status: str
    created_at: datetime


class TreeReportSummaryOut(BaseModel):
    id: UUID
    reference_code: str
    category: str
    status: str
    priority: str
    created_at: datetime
    has_evidence: bool
    description: Optional[str] = None
    evidence_urls: Optional[List[str]] = None


class TreeReportsResponse(BaseModel):
    restricted_private_details: bool
    total_count: int
    items: List[TreeReportSummaryOut]


class TreeRiskRecordOut(BaseModel):
    id: UUID
    failure_likelihood_score: int
    impact_severity_score: int
    target_rating_score: int
    composite_risk_score: int
    risk_tier: str
    recommended_action: str
    methodology_version: str
    factor_breakdown: Dict[str, Any]
    assessor_name: Optional[str] = None
    assessor_role: Optional[str] = None
    created_at: datetime


class TreeInspectionItemOut(BaseModel):
    id: UUID
    report_id: Optional[UUID] = None
    inspector_role: Optional[str] = None
    inspector_name: Optional[str] = None
    trunk_condition: str
    root_zone_condition: str
    canopy_dieback_pct: float
    lean_angle_deg: float
    pest_or_disease_signs: bool
    target_occupancy: str
    inspection_notes: str
    inspected_at: datetime
    risk_assessment: Optional[TreeRiskRecordOut] = None


class TreeInspectionsResponse(BaseModel):
    restricted: bool
    restriction_reason: Optional[str] = None
    total_count: int
    items: List[TreeInspectionItemOut]


class TreeWorkOrderItemOut(BaseModel):
    id: UUID
    report_id: Optional[UUID] = None
    risk_assessment_id: Optional[UUID] = None
    title: str
    action_type: str
    status: str
    instructions: Optional[str] = None
    completion_notes: Optional[str] = None
    completion_evidence_urls: Optional[List[str]] = None
    verified_at: Optional[datetime] = None
    created_at: datetime


class TreeWorkOrdersResponse(BaseModel):
    restricted_details: bool
    total_count: int
    items: List[TreeWorkOrderItemOut]


class TreeEnvironmentOut(BaseModel):
    locality: str
    ward_name: Optional[str] = None
    greenpulse_assessment_id: Optional[UUID] = None
    observed_at: Optional[datetime] = None
    canopy_and_vegetation_context: Dict[str, Any]
    thermal_context: Dict[str, Any]
    air_quality_context: Dict[str, Any]
    green_space_access_context: Dict[str, Any]
    road_proximity_context: Dict[str, Any]
    data_gaps: List[str]
    limitation_notice: str


class TreeGalleryItemOut(BaseModel):
    url: str
    source_type: str
    uploader_role: str
    evidence_type: str
    verification_status: str
    uploaded_at: datetime
    caption: Optional[str] = None


class TreeGalleryResponse(BaseModel):
    items: List[TreeGalleryItemOut]


class TreeTimelineEventOut(BaseModel):
    event_id: str
    event_type: str
    title: str
    summary: str
    source_type: str
    timestamp: datetime
    reference_id: Optional[str] = None
    link: Optional[str] = None


class TreeHistoryResponse(BaseModel):
    tree_id: UUID
    snapshots: List[TreeSnapshotOut]
    events: List[TreeTimelineEventOut]
    reports: List[Dict[str, Any]]
    inspections: List[Dict[str, Any]]
    work_orders: List[Dict[str, Any]]


# --- Page 5: Officer Case Management & Triage ---

class CaseListItemOut(BaseModel):
    id: UUID
    reference_code: str
    tree_id: Optional[UUID] = None
    external_tree_id: Optional[str] = None
    category: str
    ward_name: Optional[str] = None
    latitude: float
    longitude: float
    public_status: str
    internal_status: str
    operational_priority: str
    priority_score: int
    priority_reasons: List[str]
    has_evidence: bool
    assigned_inspector_id: Optional[UUID] = None
    assigned_inspector_name: Optional[str] = None
    assigned_officer_id: Optional[UUID] = None
    assigned_officer_name: Optional[str] = None
    next_action: str
    is_overdue: bool
    age_days: int
    created_at: datetime
    updated_at: datetime


class CaseQueueFiltersOut(BaseModel):
    localities: List[str]
    categories: List[str]
    statuses: List[str]
    officers: List[Dict[str, str]]
    tab_counts: Dict[str, int]


class CaseQueueResponse(BaseModel):
    items: List[CaseListItemOut]
    pagination: PaginationOut
    available_filters: CaseQueueFiltersOut


class CaseAnalyticsOverviewOut(BaseModel):
    newly_submitted: int
    awaiting_review: int
    awaiting_inspection: int
    inspection_in_progress: int
    awaiting_risk_review: int
    action_required: int
    overdue_cases: int
    verified_and_closed: int
    overdue_threshold_days: int
    tab_counts: Dict[str, int]


class CaseNoteCreate(BaseModel):
    content: str = Field(min_length=2, max_length=2000)


class CaseNoteOut(BaseModel):
    id: UUID
    author_name: Optional[str] = None
    author_role: Optional[str] = None
    note_type: str
    content: str
    is_private: bool
    created_at: datetime


class CaseStatusUpdate(BaseModel):
    internal_status: str
    reason: Optional[str] = Field(None, max_length=1000)


class CaseInfoRequest(BaseModel):
    message: str = Field(min_length=5, max_length=1000)


class CaseLinkTreeRequest(BaseModel):
    tree_id: UUID


class CaseDuplicateAction(BaseModel):
    target_report_id: UUID
    action: str = Field(..., pattern="^(mark_related|confirm_duplicate)$")
    reason: Optional[str] = Field(None, max_length=500)


class CaseAssignRequest(BaseModel):
    inspector_id: UUID
    inspection_type: str = Field("field_arboricultural", max_length=64)
    due_at: Optional[datetime] = None
    jurisdiction: Optional[str] = Field(None, max_length=128)
    instructions: Optional[str] = Field(None, max_length=2000)


class CaseDecisionCreate(BaseModel):
    decision_outcome: str = Field(..., pattern="^(approve_intervention|monitor_only|further_review|no_action_required|reject)$")
    approved_intervention: Optional[str] = Field(None, max_length=128)
    reasoning: str = Field(min_length=5, max_length=2000)
    responsible_team: Optional[str] = Field(None, max_length=128)
    create_work_order: bool = False
    work_order_title: Optional[str] = Field(None, max_length=255)
    work_order_instructions: Optional[str] = Field(None, max_length=2000)


class CaseDetailOut(BaseModel):
    id: UUID
    reference_code: str
    tree_id: Optional[UUID] = None
    external_tree_id: Optional[str] = None
    tree_species_common: Optional[str] = None
    tree_species_scientific: Optional[str] = None
    tree_ward: Optional[str] = None
    category: str
    description: str
    latitude: float
    longitude: float
    ward_name: Optional[str] = None
    evidence_urls: List[str]
    public_status: str
    internal_status: str
    allowed_next_statuses: List[str]
    operational_priority: str
    priority_score: int
    priority_reasons: List[str]
    priority_disclaimer: str
    assigned_officer_name: Optional[str] = None
    duplicate_of_report_id: Optional[UUID] = None
    related_report_ids: List[str]
    info_request_message: Optional[str] = None
    decision_outcome: Optional[str] = None
    approved_intervention: Optional[str] = None
    decision_reasoning: Optional[str] = None
    responsible_team: Optional[str] = None
    decision_at: Optional[datetime] = None
    age_days: int
    is_overdue: bool
    created_at: datetime
    updated_at: datetime
    notes: List[CaseNoteOut]
    duplicate_candidates: List[Dict[str, Any]]
    nearby_trees: List[Dict[str, Any]]
    inspection_tasks: List[Dict[str, Any]]
    inspections: List[Dict[str, Any]]
    risk_assessments: List[Dict[str, Any]]
    work_orders: List[Dict[str, Any]]


class CaseActivityOut(BaseModel):
    id: str
    action: str
    actor_name: Optional[str] = None
    actor_role: Optional[str] = None
    details: Dict[str, Any]
    created_at: datetime


# --- Page 6: Field Inspection & Tree Observation Workspace ---

class InspectionTaskListItemOut(BaseModel):
    id: UUID
    task_reference: str
    report_id: Optional[UUID] = None
    case_reference: Optional[str] = None
    tree_id: Optional[UUID] = None
    external_tree_id: Optional[str] = None
    species_common: Optional[str] = None
    locality: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    inspector_id: Optional[UUID] = None
    inspector_name: Optional[str] = None
    inspection_type: str
    status: str
    priority: str
    due_at: Optional[datetime] = None
    field_inspection_id: Optional[UUID] = None
    created_at: datetime


class InspectionDashboardOut(BaseModel):
    summary: Dict[str, int]
    tasks: List[InspectionTaskListItemOut]
    pagination: PaginationOut
    available_filters: Dict[str, List[str]]
    map_features: Dict[str, Any]


class InspectionStartPayload(BaseModel):
    latitude: Optional[float] = Field(None, ge=12.5, le=13.5)
    longitude: Optional[float] = Field(None, ge=77.0, le=78.0)
    accuracy_m: Optional[float] = Field(None, ge=0.0, le=5000.0)
    discrepancy_reason: Optional[str] = Field(None, max_length=1000)


class InspectionDraftPayload(BaseModel):
    tree_id: Optional[UUID] = None
    gps_latitude: Optional[float] = Field(None, ge=12.5, le=13.5)
    gps_longitude: Optional[float] = Field(None, ge=77.0, le=78.0)
    gps_accuracy_m: Optional[float] = Field(None, ge=0.0, le=5000.0)
    gps_discrepancy_reason: Optional[str] = Field(None, max_length=1000)
    draft_data: Dict[str, Any]


class InspectionEvidenceCreate(BaseModel):
    category: str = Field(..., pattern="^(overall|trunk|crown|root_zone|defects|target|additional)$")
    data_url_or_ref: str = Field(min_length=5, max_length=2_500_000)
    caption: Optional[str] = Field(None, max_length=255)


class InspectionSubmitPayload(BaseModel):
    idempotency_key: str = Field(min_length=6, max_length=128)
    declaration_confirmed: bool = True
    tree_id: Optional[UUID] = None
    trunk_condition: str = Field(..., pattern="^(sound|minor_cavity|crack_or_decay|severe_structural_defect)$")
    root_zone_condition: str = Field(..., pattern="^(stable|compacted_or_paved|girdled_or_damaged|heaving_or_exposed)$")
    canopy_dieback_pct: float = Field(ge=0.0, le=100.0)
    lean_angle_deg: float = Field(ge=0.0, le=90.0)
    pest_or_disease_signs: bool = False
    target_occupancy: str = Field(..., pattern="^(low|moderate|high|critical_corridor)$")
    inspection_notes: str = Field(min_length=5, max_length=4000)
    height_m: Optional[float] = Field(None, gt=0.0, le=100.0)
    girth_cm: Optional[float] = Field(None, gt=0.0, le=2000.0)
    canopy_diameter_m: Optional[float] = Field(None, gt=0.0, le=100.0)
    draft_data: Optional[Dict[str, Any]] = None


class InspectionRiskReadinessOut(BaseModel):
    inspection_id: UUID
    field_inspection_id: Optional[UUID] = None
    ready_for_assessment: bool
    missing_fields: List[str]
    handoff_url: Optional[str] = None
    inputs_preview: Dict[str, Any]


# --- Page 7: Structural Risk Assessment & Decision-Support Engine ---

class RiskAssessmentCreatePayload(BaseModel):
    inspection_id: UUID
    methodology_version: str = Field("Bengaluru-Urban-Forest-Manual-v1", max_length=64)


class RiskAssessmentCalculatePayload(BaseModel):
    methodology_version: str = Field("Bengaluru-Urban-Forest-Manual-v1", max_length=64)
    trunk_condition: Optional[str] = None
    root_zone_condition: Optional[str] = None
    canopy_dieback_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    lean_angle_deg: Optional[float] = Field(None, ge=0.0, le=90.0)
    pest_or_disease_signs: Optional[bool] = None
    target_occupancy: Optional[str] = None
    # Optional v2 manual table multipliers
    height_factor: Optional[float] = Field(None, ge=1.0, le=5.0)
    parts_likely_to_fail_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    probability_of_failure_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    target_hazard_factor: Optional[float] = Field(None, ge=1.0, le=5.0)


class RiskAssessmentReviewPayload(BaseModel):
    decision: str = Field(..., pattern="^(approve|request_clarification|return_for_inspection)$")
    review_notes: str = Field(min_length=5, max_length=2000)


class RiskReinspectionRequestPayload(BaseModel):
    reason: str = Field(min_length=5, max_length=2000)


class RiskAssessmentQueueItemOut(BaseModel):
    id: str
    assessment_reference: str
    inspection_id: UUID
    tree_id: UUID
    external_tree_id: Optional[str] = None
    species_common: Optional[str] = None
    report_id: Optional[UUID] = None
    case_reference: Optional[str] = None
    locality: Optional[str] = None
    inspector_name: Optional[str] = None
    assessor_name: Optional[str] = None
    assessment_status: str
    review_status: str
    methodology_version: str
    composite_risk_score: Optional[int] = None
    risk_tier: str
    submitted_at: datetime


class RiskAssessmentDashboardOut(BaseModel):
    kpis: Dict[str, int]
    items: List[RiskAssessmentQueueItemOut]
    pagination: PaginationOut
    available_filters: Dict[str, List[Any]]


# --- Page 11: Environmental Stress Laboratory ---

class AirQualityIngestRow(BaseModel):
    station_code: str = Field(min_length=2, max_length=64)
    station_name: str = Field(min_length=2, max_length=255)
    agency: str = Field(min_length=2, max_length=64)
    locality: Optional[str] = None
    ward_name: Optional[str] = None
    latitude: float = Field(ge=12.5, le=13.5)
    longitude: float = Field(ge=77.0, le=78.0)
    observed_at: datetime
    pm25: Optional[float] = Field(None, ge=0.0, le=2000.0)
    pm10: Optional[float] = Field(None, ge=0.0, le=3000.0)
    no2: Optional[float] = Field(None, ge=0.0, le=2000.0)
    so2: Optional[float] = Field(None, ge=0.0, le=2000.0)
    co: Optional[float] = Field(None, ge=0.0, le=200.0)
    o3: Optional[float] = Field(None, ge=0.0, le=2000.0)
    aqi: Optional[int] = Field(None, ge=0, le=1000)


class AirQualityIngestPayload(BaseModel):
    dataset_name: str = Field(min_length=3, max_length=255)
    source_authority: str = Field("CPCB / KSPCB", max_length=255)
    version: str = Field("1.0.0", max_length=64)
    is_simulated: bool = False
    observations: List[AirQualityIngestRow] = Field(min_length=1, max_length=500)


class ThermalSceneCreatePayload(BaseModel):
    dataset_name: str = Field(min_length=3, max_length=255)
    source_authority: str = Field("USGS Landsat Collection 2 Level-2", max_length=255)
    satellite: str = Field("Landsat-9", max_length=64)
    product: str = Field("Collection 2 Level-2 Surface Temperature", max_length=128)
    scene_date: datetime
    spatial_resolution_m: float = Field(30.0, gt=0.0, le=1000.0)
    cloud_cover_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    processing_method: str = Field("USGS C2L2 ST_B10 Kelvin-to-Celsius conversion", max_length=255)
    locality: Optional[str] = None
    ward_name: Optional[str] = None
    mean_lst_c: float = Field(ge=-10.0, le=75.0)
    min_lst_c: Optional[float] = Field(None, ge=-10.0, le=75.0)
    max_lst_c: Optional[float] = Field(None, ge=-10.0, le=75.0)
    p90_lst_c: Optional[float] = Field(None, ge=-10.0, le=75.0)
    built_up_mean_lst_c: Optional[float] = Field(None, ge=-10.0, le=75.0)
    vegetated_mean_lst_c: Optional[float] = Field(None, ge=-10.0, le=75.0)
    is_simulated: bool = False


class VegetationProcessPayload(BaseModel):
    dataset_name: str = Field("Sentinel-2 L2A Vegetation Scene", min_length=3, max_length=255)
    source_authority: str = Field("Copernicus Sentinel-2", max_length=255)
    scene_date: datetime
    cloud_cover_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    locality: Optional[str] = None
    ward_name: Optional[str] = None
    red_b4_values: List[float] = Field(min_length=1, max_length=2000)
    nir_b8_values: List[float] = Field(min_length=1, max_length=2000)
    blue_b2_values: Optional[List[float]] = None
    run_async: bool = False
    is_simulated: bool = False


class ClimateRainfallRow(BaseModel):
    source_type: str = Field(..., pattern="^(observed_station|reanalysis|spatial_estimate)$")
    provider: str = Field(min_length=2, max_length=64)
    locality: Optional[str] = None
    ward_name: Optional[str] = None
    period_start: datetime
    period_end: datetime
    spatial_resolution: str = Field(min_length=2, max_length=64)
    temporal_resolution: str = Field(min_length=2, max_length=64)
    rainfall_mm: float = Field(ge=0.0, le=5000.0)
    historical_normal_mm: Optional[float] = Field(None, ge=0.0, le=5000.0)
    mean_temp_c: Optional[float] = Field(None, ge=-10.0, le=55.0)


class ClimateRainfallIngestPayload(BaseModel):
    dataset_name: str = Field(min_length=3, max_length=255)
    source_authority: str = Field("KSNDMC / ERA5-Land", max_length=255)
    is_simulated: bool = False
    records: List[ClimateRainfallRow] = Field(min_length=1, max_length=500)


class EnvironmentalAnalysisCreatePayload(BaseModel):
    locality: str = Field(min_length=2, max_length=255)
    ward_name: Optional[str] = None
    date_range: str = Field("all", pattern="^(all|7d|30d|90d|1y|5y)$")
    min_lst_c: float = Field(34.0, ge=15.0, le=60.0)
    max_ndvi: float = Field(0.25, ge=-1.0, le=1.0)
    min_pm25: float = Field(60.0, ge=0.0, le=500.0)
    min_tree_count: int = Field(10, ge=0, le=500)


class EnvironmentalReportRequest(BaseModel):
    locality: str = Field(min_length=2, max_length=255)
    date_range: str = Field("all", pattern="^(all|7d|30d|90d|1y|5y)$")
    format: str = Field("json", pattern="^(json|csv|geojson)$")
