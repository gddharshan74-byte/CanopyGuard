import enum
import uuid
from datetime import datetime, timezone
from typing import Optional

from geoalchemy2 import Geometry
from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserRole(str, enum.Enum):
    CITIZEN = "citizen"
    INSPECTOR = "inspector"
    COORDINATOR = "coordinator"
    MAINTENANCE = "maintenance"
    RESEARCHER = "researcher"
    ADMIN = "admin"


class DataProvenanceType(str, enum.Enum):
    OFFICIAL_SOURCE = "Official source"
    DERIVED = "Derived"
    CITIZEN_SUBMITTED = "Citizen submitted"
    FIELD_OBSERVED = "Field observed"
    SIMULATED_DEMO = "Simulated demo"


class ReportStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    TRIAGED = "triaged"
    INSPECTION_SCHEDULED = "inspection_scheduled"
    INSPECTED = "inspected"
    WORK_ORDER_CREATED = "work_order_created"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    VERIFIED = "verified"
    CLOSED = "closed"


class WorkOrderStatus(str, enum.Enum):
    OPEN = "open"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    VERIFIED = "verified"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.CITIZEN, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ward_scope: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class DatasetRelease(Base):
    __tablename__ = "dataset_releases"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    version: Mapped[str] = mapped_column(String(64), nullable=False)
    provenance_type: Mapped[DataProvenanceType] = mapped_column(
        Enum(DataProvenanceType), nullable=False
    )
    source_authority: Mapped[str] = mapped_column(String(255), nullable=False)
    source_date: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    geographic_scope: Mapped[str] = mapped_column(String(255), default="Bengaluru, Karnataka")
    source_format: Mapped[str] = mapped_column(String(32), nullable=False)
    archive_sha256: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    record_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    duplicate_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    invalid_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    fields_found: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    extraction_manifest: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    trees: Mapped[list["Tree"]] = relationship(back_populates="dataset_release")


class Tree(Base):
    __tablename__ = "trees"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("dataset_releases.id"), nullable=False, index=True
    )
    external_tree_id: Mapped[Optional[str]] = mapped_column(String(128), index=True, nullable=True)
    species_scientific: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    species_common: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(128), index=True, nullable=True)
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    road_or_park: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    geom: Mapped[Optional[object]] = mapped_column(
        Geometry(geometry_type="POINT", srid=4326), nullable=True
    )
    height_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    girth_cm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    canopy_diameter_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    health_status: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    provenance_type: Mapped[DataProvenanceType] = mapped_column(
        Enum(DataProvenanceType), nullable=False
    )
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    raw_attributes: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    dataset_release: Mapped["DatasetRelease"] = relationship(back_populates="trees")
    snapshots: Mapped[list["TreeSnapshot"]] = relationship(back_populates="tree")
    observations: Mapped[list["TreeObservation"]] = relationship(back_populates="tree")
    reports: Mapped[list["CitizenReport"]] = relationship(back_populates="tree")
    inspections: Mapped[list["FieldInspection"]] = relationship(back_populates="tree")
    work_orders: Mapped[list["WorkOrder"]] = relationship(back_populates="tree")

    __table_args__ = (
        Index("ix_trees_lat_lng", "latitude", "longitude"),
        Index("ix_trees_species_common", "species_common"),
        Index("ix_trees_species_scientific", "species_scientific"),
        Index("ix_trees_health_status", "health_status"),
    )


class TreeSnapshot(Base):
    """Immutable historical snapshot of a tree's source census release attributes."""
    __tablename__ = "tree_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tree_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trees.id"), nullable=False, index=True)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("dataset_releases.id"), nullable=False, index=True
    )
    source_feature_id: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    raw_attributes: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    parsed_attributes: Mapped[dict] = mapped_column(JSON, nullable=False)
    imported_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    tree: Mapped["Tree"] = relationship(back_populates="snapshots")
    dataset_release: Mapped["DatasetRelease"] = relationship()


class TreeObservation(Base):
    """Independent observation record; never overwrites original census snapshots."""
    __tablename__ = "tree_observations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tree_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trees.id"), nullable=False, index=True)
    observer_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    observer_role: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    source_type: Mapped[DataProvenanceType] = mapped_column(
        Enum(DataProvenanceType), nullable=False
    )
    observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )
    height_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    girth_cm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    canopy_diameter_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    crown_density: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    health_status: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    visible_injuries: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    evidence_urls: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    verification_status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    tree: Mapped["Tree"] = relationship(back_populates="observations")


class CitizenReport(Base):
    __tablename__ = "citizen_reports"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reference_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    tree_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("trees.id"), nullable=True, index=True
    )
    reporter_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    ward_name: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    status: Mapped[ReportStatus] = mapped_column(
        Enum(ReportStatus), default=ReportStatus.SUBMITTED, nullable=False, index=True
    )
    priority: Mapped[str] = mapped_column(String(32), default="normal", nullable=False)
    assigned_coordinator_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    evidence_urls: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# --- Page 11: Environmental Stress Laboratory ---

class AirQualityStation(Base):
    __tablename__ = "air_quality_stations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    station_code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    agency: Mapped[str] = mapped_column(String(64), nullable=False)  # CPCB, KSPCB, OpenCity
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    operating_status: Mapped[str] = mapped_column(String(32), default="active", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AirQualityObservation(Base):
    __tablename__ = "air_quality_observations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("air_quality_stations.id"), nullable=False, index=True)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    pm25: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # µg/m³
    pm10: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # µg/m³
    no2: Mapped[Optional[float]] = mapped_column(Float, nullable=True)   # µg/m³
    so2: Mapped[Optional[float]] = mapped_column(Float, nullable=True)   # µg/m³
    co: Mapped[Optional[float]] = mapped_column(Float, nullable=True)    # mg/m³
    o3: Mapped[Optional[float]] = mapped_column(Float, nullable=True)    # µg/m³
    aqi: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    aqi_source: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    quality_flag: Mapped[str] = mapped_column(String(32), default="valid", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ThermalScene(Base):
    __tablename__ = "thermal_scenes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    satellite: Mapped[str] = mapped_column(String(64), nullable=False)  # Landsat-8, Landsat-9
    product: Mapped[str] = mapped_column(String(128), nullable=False)  # Collection 2 Level-2 ST
    scene_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    spatial_resolution_m: Mapped[float] = mapped_column(Float, default=30.0, nullable=False)
    cloud_cover_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    processing_method: Mapped[str] = mapped_column(String(255), nullable=False)
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    mean_lst_c: Mapped[float] = mapped_column(Float, nullable=False)
    min_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    max_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    p90_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    built_up_mean_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vegetated_mean_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    hotspot_geojson: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    quality_status: Mapped[str] = mapped_column(String(32), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class VegetationScene(Base):
    __tablename__ = "vegetation_scenes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    satellite: Mapped[str] = mapped_column(String(64), default="Sentinel-2", nullable=False)
    product: Mapped[str] = mapped_column(String(128), default="L2A Surface Reflectance", nullable=False)
    scene_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    spatial_resolution_m: Mapped[float] = mapped_column(Float, default=10.0, nullable=False)
    cloud_cover_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    red_band_mean: Mapped[float] = mapped_column(Float, nullable=False)   # B4
    nir_band_mean: Mapped[float] = mapped_column(Float, nullable=False)   # B8
    blue_band_mean: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # B2 optional
    mean_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    min_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    max_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    mean_evi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    pixel_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    distribution_buckets: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    processing_status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    processing_method: Mapped[str] = mapped_column(
        String(255), default="NDVI = (B8 - B4) / (B8 + B4)", nullable=False
    )
    job_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ClimateRainfallRecord(Base):
    __tablename__ = "climate_rainfall_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    source_type: Mapped[str] = mapped_column(String(32), nullable=False)  # observed_station | reanalysis | spatial_estimate
    provider: Mapped[str] = mapped_column(String(64), nullable=False)     # KSNDMC | ERA5-Land
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    spatial_resolution: Mapped[str] = mapped_column(String(64), nullable=False)
    temporal_resolution: Mapped[str] = mapped_column(String(64), nullable=False)
    rainfall_mm: Mapped[float] = mapped_column(Float, nullable=False)
    historical_normal_mm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    anomaly_mm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    mean_temp_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class EnvironmentalAnalysisRecord(Base):
    __tablename__ = "environmental_analysis_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    locality: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    criteria: Mapped[dict] = mapped_column(JSON, nullable=False)
    hotspots: Mapped[list] = mapped_column(JSON, nullable=False)
    dataset_release_ids: Mapped[list] = mapped_column(JSON, nullable=False)
    processing_assumptions: Mapped[dict] = mapped_column(JSON, nullable=False)
    report_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    tree: Mapped[Optional["Tree"]] = relationship(back_populates="reports")
    workflow: Mapped[Optional["CaseWorkflow"]] = relationship(
        back_populates="report", uselist=False, foreign_keys="CaseWorkflow.report_id"
    )
    notes: Mapped[list["CaseNote"]] = relationship(back_populates="report")
    inspection_tasks: Mapped[list["InspectionTask"]] = relationship(back_populates="report")


class CaseWorkflow(Base):
    """
    Officer case-management state, explainable operational priority, duplicate links,
    and intervention decisions linked 1:1 to an immutable CitizenReport submission.
    """
    __tablename__ = "case_workflows"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    report_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("citizen_reports.id"), unique=True, nullable=False, index=True
    )
    internal_status: Mapped[str] = mapped_column(
        String(48), default="submitted", nullable=False, index=True
    )
    operational_priority: Mapped[str] = mapped_column(String(32), default="normal", nullable=False)
    priority_score: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    priority_reasons: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    assigned_officer_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True, index=True
    )
    duplicate_of_report_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=True
    )
    related_report_ids: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    info_request_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    decision_outcome: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    approved_intervention: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    decision_reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    responsible_team: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    decision_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id"), nullable=True)
    decision_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sla_due_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    report: Mapped["CitizenReport"] = relationship(
        back_populates="workflow", foreign_keys=[report_id]
    )


class CaseNote(Base):
    """Private internal officer notes and audit trail commentary; never exposed publicly."""
    __tablename__ = "case_notes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    report_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=False, index=True
    )
    author_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    note_type: Mapped[str] = mapped_column(String(32), default="internal_note", nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_private: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    report: Mapped["CitizenReport"] = relationship(back_populates="notes")


class InspectionTask(Base):
    """
    Page 5 -> Page 6 field inspection assignment, GPS verification, draft persistence,
    evidence collection, and Page 7 risk handoff record.
    """
    __tablename__ = "inspection_tasks"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    task_reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    report_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=True, index=True
    )
    tree_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("trees.id"), nullable=True, index=True
    )
    assigned_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    inspector_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True, index=True
    )
    inspection_type: Mapped[str] = mapped_column(
        String(64), default="field_arboricultural", nullable=False
    )
    jurisdiction: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    instructions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(48), default="assigned", nullable=False, index=True)
    due_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    accepted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    gps_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    gps_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    gps_accuracy_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    gps_discrepancy_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    gps_discrepancy_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    draft_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    evidence_items: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    idempotency_key: Mapped[Optional[str]] = mapped_column(String(128), unique=True, nullable=True)
    field_inspection_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("field_inspections.id"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    report: Mapped[Optional["CitizenReport"]] = relationship(back_populates="inspection_tasks")
    tree: Mapped[Optional["Tree"]] = relationship()
    field_inspection: Mapped[Optional["FieldInspection"]] = relationship()


class FieldInspection(Base):
    __tablename__ = "field_inspections"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tree_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trees.id"), nullable=False, index=True)
    report_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=True, index=True
    )
    inspector_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    inspection_notes: Mapped[str] = mapped_column(Text, nullable=False)
    trunk_condition: Mapped[str] = mapped_column(String(64), nullable=False)
    root_zone_condition: Mapped[str] = mapped_column(String(64), nullable=False)
    canopy_dieback_pct: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    lean_angle_deg: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    pest_or_disease_signs: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    target_occupancy: Mapped[str] = mapped_column(String(64), default="moderate", nullable=False)
    inspected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    tree: Mapped["Tree"] = relationship(back_populates="inspections")
    risk_assessment: Mapped[Optional["RiskAssessment"]] = relationship(
        back_populates="inspection", uselist=False
    )


class RiskAssessment(Base):
    """
    Explainable risk assessment based on on-site Bengaluru Urban Forest Manual
    arboricultural inputs. Never populated from satellite imagery alone.
    """
    __tablename__ = "risk_assessments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    inspection_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("field_inspections.id"), unique=True, nullable=False
    )
    assessor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    failure_likelihood_score: Mapped[int] = mapped_column(Integer, nullable=False)
    impact_severity_score: Mapped[int] = mapped_column(Integer, nullable=False)
    target_rating_score: Mapped[int] = mapped_column(Integer, nullable=False)
    composite_risk_score: Mapped[int] = mapped_column(Integer, nullable=False)
    risk_tier: Mapped[str] = mapped_column(String(32), nullable=False)
    recommended_action: Mapped[str] = mapped_column(String(255), nullable=False)
    methodology_version: Mapped[str] = mapped_column(
        String(64), default="Bengaluru-Urban-Forest-Manual-v1", nullable=False
    )
    factor_breakdown: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    inspection: Mapped["FieldInspection"] = relationship(back_populates="risk_assessment")


class RiskAssessmentRecord(Base):
    """
    Page 7 immutable structural risk assessment history, review decisions, and
    methodology snapshots. Keeps multiple historical assessments per tree/inspection
    without breaking legacy RiskAssessment links.
    """
    __tablename__ = "risk_assessment_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    assessment_reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    risk_assessment_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("risk_assessments.id"), nullable=True, index=True
    )
    inspection_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("field_inspections.id"), nullable=False, index=True
    )
    tree_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trees.id"), nullable=False, index=True)
    report_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=True, index=True
    )
    assessor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), nullable=False)
    assessment_status: Mapped[str] = mapped_column(
        String(32), default="calculated", nullable=False, index=True
    )
    review_status: Mapped[str] = mapped_column(
        String(32), default="pending_review", nullable=False, index=True
    )
    reviewer_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id"), nullable=True)
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    methodology_version: Mapped[str] = mapped_column(
        String(64), default="Bengaluru-Urban-Forest-Manual-v1", nullable=False
    )
    input_snapshot: Mapped[dict] = mapped_column(JSON, nullable=False)
    calculation_result: Mapped[dict] = mapped_column(JSON, nullable=False)
    composite_risk_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    risk_tier: Mapped[str] = mapped_column(String(48), nullable=False)
    recommended_action: Mapped[str] = mapped_column(String(255), nullable=False)
    explanation_text: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    superseded_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("risk_assessment_records.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class WorkOrder(Base):
    __tablename__ = "work_orders"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tree_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("trees.id"), nullable=False, index=True)
    report_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("citizen_reports.id"), nullable=True
    )
    risk_assessment_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("risk_assessments.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    action_type: Mapped[str] = mapped_column(String(64), nullable=False)
    instructions: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[WorkOrderStatus] = mapped_column(
        Enum(WorkOrderStatus), default=WorkOrderStatus.OPEN, nullable=False, index=True
    )
    assigned_to_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    completion_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    completion_evidence_urls: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    verified_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    tree: Mapped["Tree"] = relationship(back_populates="work_orders")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    action: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    entity_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    details: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# Phase 2 Preparation: GreenPulse Locality Intelligence
class GreenPulseAssessment(Base):
    __tablename__ = "greenpulse_assessments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    locality_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    ward_code: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    indicators: Mapped[dict] = mapped_column(JSON, nullable=False)
    data_gaps: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    recommendations: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


# --- Page 11: Environmental Stress Laboratory ---

class AirQualityStation(Base):
    __tablename__ = "air_quality_stations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    station_code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    agency: Mapped[str] = mapped_column(String(64), nullable=False)  # CPCB, KSPCB, OpenCity
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    operating_status: Mapped[str] = mapped_column(String(32), default="active", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AirQualityObservation(Base):
    __tablename__ = "air_quality_observations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("air_quality_stations.id"), nullable=False, index=True)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    observed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    pm25: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # µg/m³
    pm10: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # µg/m³
    no2: Mapped[Optional[float]] = mapped_column(Float, nullable=True)   # µg/m³
    so2: Mapped[Optional[float]] = mapped_column(Float, nullable=True)   # µg/m³
    co: Mapped[Optional[float]] = mapped_column(Float, nullable=True)    # mg/m³
    o3: Mapped[Optional[float]] = mapped_column(Float, nullable=True)    # µg/m³
    aqi: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    aqi_source: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    quality_flag: Mapped[str] = mapped_column(String(32), default="valid", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ThermalScene(Base):
    __tablename__ = "thermal_scenes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    satellite: Mapped[str] = mapped_column(String(64), nullable=False)  # Landsat-8, Landsat-9
    product: Mapped[str] = mapped_column(String(128), nullable=False)  # Collection 2 Level-2 ST
    scene_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    spatial_resolution_m: Mapped[float] = mapped_column(Float, default=30.0, nullable=False)
    cloud_cover_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    processing_method: Mapped[str] = mapped_column(String(255), nullable=False)
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    mean_lst_c: Mapped[float] = mapped_column(Float, nullable=False)
    min_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    max_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    p90_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    built_up_mean_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vegetated_mean_lst_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    hotspot_geojson: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    quality_status: Mapped[str] = mapped_column(String(32), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class VegetationScene(Base):
    __tablename__ = "vegetation_scenes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    satellite: Mapped[str] = mapped_column(String(64), default="Sentinel-2", nullable=False)
    product: Mapped[str] = mapped_column(String(128), default="L2A Surface Reflectance", nullable=False)
    scene_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    spatial_resolution_m: Mapped[float] = mapped_column(Float, default=10.0, nullable=False)
    cloud_cover_pct: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    red_band_mean: Mapped[float] = mapped_column(Float, nullable=False)   # B4
    nir_band_mean: Mapped[float] = mapped_column(Float, nullable=False)   # B8
    blue_band_mean: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # B2 optional
    mean_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    min_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    max_ndvi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    mean_evi: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    pixel_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    distribution_buckets: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    processing_status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    processing_method: Mapped[str] = mapped_column(
        String(255), default="NDVI = (B8 - B4) / (B8 + B4)", nullable=False
    )
    job_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ClimateRainfallRecord(Base):
    __tablename__ = "climate_rainfall_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_release_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("dataset_releases.id"), nullable=False, index=True)
    source_type: Mapped[str] = mapped_column(String(32), nullable=False)  # observed_station | reanalysis | spatial_estimate
    provider: Mapped[str] = mapped_column(String(64), nullable=False)     # KSNDMC | ERA5-Land
    locality: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    spatial_resolution: Mapped[str] = mapped_column(String(64), nullable=False)
    temporal_resolution: Mapped[str] = mapped_column(String(64), nullable=False)
    rainfall_mm: Mapped[float] = mapped_column(Float, nullable=False)
    historical_normal_mm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    anomaly_mm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    mean_temp_c: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class EnvironmentalAnalysisRecord(Base):
    __tablename__ = "environmental_analysis_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    analysis_reference: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    locality: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    ward_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    criteria: Mapped[dict] = mapped_column(JSON, nullable=False)
    hotspots: Mapped[list] = mapped_column(JSON, nullable=False)
    dataset_release_ids: Mapped[list] = mapped_column(JSON, nullable=False)
    processing_assumptions: Mapped[dict] = mapped_column(JSON, nullable=False)
    report_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
