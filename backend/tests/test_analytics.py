from datetime import datetime, timedelta, timezone
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models import (
    AuditLog,
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
    FieldInspection,
    GreenPulseAssessment,
    ReportStatus,
    RiskAssessment,
    Tree,
    User,
    UserRole,
    WorkOrder,
    WorkOrderStatus,
)


@pytest.fixture()
def db_session():
    """Run each test inside a rolled-back PostgreSQL transaction so live DB stays clean."""
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture()
def client(db_session: Session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _make_auth_header(user: User) -> dict:
    token = create_access_token(subject=user.email, role=user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def seeded_analytics_data(db_session: Session):
    now = datetime.now(timezone.utc)
    suffix = uuid.uuid4().hex[:6]

    admin = User(
        email=f"test-admin-{suffix}@canopyguard.local",
        full_name="Test Admin",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.ADMIN,
    )
    inspector = User(
        email=f"test-inspector-{suffix}@canopyguard.local",
        full_name="Test Inspector",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    maint = User(
        email=f"test-maint-{suffix}@canopyguard.local",
        full_name="Test Maintenance",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.MAINTENANCE,
    )
    citizen = User(
        email=f"test-citizen-{suffix}@canopyguard.local",
        full_name="Test Citizen",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    db_session.add_all([admin, inspector, maint, citizen])
    db_session.flush()

    release = DatasetRelease(
        name=f"Test BBMP Subset {suffix}",
        version="2.0.0-test",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        source_authority="BBMP Test Authority",
        source_date="2026-11-01",
        source_format="geojson",
        record_count=2,
        valid_count=2,
        duplicate_count=0,
        invalid_count=0,
        is_simulated=False,
        is_active=True,
    )
    db_session.add(release)
    db_session.flush()

    tree_indira = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"TST-IND-{suffix}",
        species_scientific="Pongamia pinnata",
        species_common="Honge",
        ward_name="Indiranagar Test Ward",
        locality="Indiranagar",
        latitude=12.9784,
        longitude=77.6408,
        height_m=12.4,
        girth_cm=130.0,
        canopy_diameter_m=7.5,
        health_status="Good",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    tree_malleswaram = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"TST-MAL-{suffix}",
        species_scientific="Unknown botanical taxon",
        species_common="Unlisted Tree",
        ward_name="Malleswaram Test Ward",
        locality="Malleswaram",
        latitude=13.0031,
        longitude=77.5643,
        height_m=15.0,
        girth_cm=180.0,
        canopy_diameter_m=None,
        health_status=None,
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    db_session.add_all([tree_indira, tree_malleswaram])
    db_session.flush()

    old_report = CitizenReport(
        reference_code=f"CG-T1{suffix[:4].upper()}",
        tree_id=tree_indira.id,
        reporter_user_id=citizen.id,
        category="leaning_or_damaged_branch",
        description="Large branch leaning near footpath",
        latitude=12.9784,
        longitude=77.6408,
        ward_name="Indiranagar Test Ward",
        status=ReportStatus.SUBMITTED,
        priority="high",
        is_simulated=False,
        created_at=now - timedelta(days=12),
        updated_at=now - timedelta(days=12),
    )
    recent_report = CitizenReport(
        reference_code=f"CG-T2{suffix[:4].upper()}",
        tree_id=tree_malleswaram.id,
        category="root_zone_excavation",
        description="Trenching near root collar",
        latitude=13.0031,
        longitude=77.5643,
        ward_name="Malleswaram Test Ward",
        status=ReportStatus.VERIFIED,
        priority="normal",
        is_simulated=False,
        created_at=now - timedelta(days=1),
        updated_at=now - timedelta(days=1),
    )
    db_session.add_all([old_report, recent_report])
    db_session.flush()

    inspection = FieldInspection(
        tree_id=tree_indira.id,
        report_id=old_report.id,
        inspector_id=inspector.id,
        inspection_notes="Crack observed at primary fork",
        trunk_condition="crack_or_decay",
        root_zone_condition="stable",
        canopy_dieback_pct=20.0,
        lean_angle_deg=14.0,
        pest_or_disease_signs=False,
        target_occupancy="high",
        inspected_at=now - timedelta(days=2),
    )
    db_session.add(inspection)
    db_session.flush()

    risk = RiskAssessment(
        inspection_id=inspection.id,
        assessor_id=inspector.id,
        failure_likelihood_score=4,
        impact_severity_score=4,
        target_rating_score=4,
        composite_risk_score=20,
        risk_tier="critical",
        recommended_action="Immediate crown reduction",
        factor_breakdown={"trunk_score": 4},
    )
    db_session.add(risk)
    db_session.flush()

    wo_overdue = WorkOrder(
        tree_id=tree_indira.id,
        report_id=old_report.id,
        risk_assessment_id=risk.id,
        title="Crown weight reduction",
        action_type="crown_pruning",
        instructions="Reduce lateral branch load",
        status=WorkOrderStatus.OPEN,
        created_at=now - timedelta(days=20),
        updated_at=now - timedelta(days=20),
    )
    wo_verified = WorkOrder(
        tree_id=tree_malleswaram.id,
        report_id=recent_report.id,
        title="Root barrier restoration",
        action_type="root_care",
        instructions="Restore soil collar",
        status=WorkOrderStatus.VERIFIED,
        verified_by_id=inspector.id,
        verified_at=now - timedelta(days=1),
        created_at=now - timedelta(days=3),
        updated_at=now - timedelta(days=1),
    )
    db_session.add_all([wo_overdue, wo_verified])

    gp = GreenPulseAssessment(
        locality_name="Malleswaram Test Ward",
        indicators={
            "observed_tree_count": {"value": 1},
            "observed_species_richness": {"value": 1},
            "air_quality_context": {"value": None, "status": "Not yet connected"},
            "land_surface_temp": {"value": None, "status": "Not yet connected"},
        },
        data_gaps=["Thermal raster missing"],
        recommendations=["Conduct ward census"],
        is_simulated=False,
    )
    db_session.add(gp)

    db_session.add(
        AuditLog(
            actor_user_id=admin.id,
            action="dataset_ingested",
            entity_type="dataset_release",
            entity_id=str(release.id),
            details={"name": release.name},
        )
    )
    db_session.add(
        AuditLog(
            actor_user_id=inspector.id,
            action="inspection_and_risk_recorded",
            entity_type="field_inspection",
            entity_id=str(inspection.id),
            details={"risk_tier": "critical"},
        )
    )
    db_session.flush()

    return {
        "admin": admin,
        "inspector": inspector,
        "maint": maint,
        "citizen": citizen,
        "tree_indira": tree_indira,
        "tree_malleswaram": tree_malleswaram,
        "old_report": old_report,
        "recent_report": recent_report,
        "wo_overdue": wo_overdue,
    }


def test_overview_kpis_and_locality_filter(client: TestClient, seeded_analytics_data):
    admin_headers = _make_auth_header(seeded_analytics_data["admin"])

    res = client.get(
        "/api/v1/analytics/overview?locality=Indiranagar%20Test%20Ward&include_simulated=false",
        headers=admin_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["access_scope"] == "full"
    assert data["kpis"]["total_trees"] == 1
    assert data["kpis"]["official_trees"] == 1
    assert data["kpis"]["simulated_trees"] == 0
    assert data["kpis"]["trees_with_health_records"] == 1
    assert data["kpis"]["citizen_reports_received"] == 1
    assert data["kpis"]["pending_inspections"] == 1
    assert data["kpis"]["high_priority_risk_assessments"] == 1
    assert data["kpis"]["open_work_orders"] == 1
    assert data["kpis"]["verified_interventions"] == 0

    # Date range filter excludes 12-day-old report when set to 7d
    res_7d = client.get(
        "/api/v1/analytics/overview?locality=Indiranagar%20Test%20Ward&date_range=7d&include_simulated=false",
        headers=admin_headers,
    )
    assert res_7d.status_code == 200
    assert res_7d.json()["kpis"]["citizen_reports_received"] == 0

    # Invalid date_range returns 400
    res_bad = client.get("/api/v1/analytics/overview?date_range=invalid", headers=admin_headers)
    assert res_bad.status_code == 400


def test_role_based_access_control_on_analytics(client: TestClient, seeded_analytics_data):
    citizen_headers = _make_auth_header(seeded_analytics_data["citizen"])
    maint_headers = _make_auth_header(seeded_analytics_data["maint"])
    admin_headers = _make_auth_header(seeded_analytics_data["admin"])

    # Public / Citizen cannot view restricted operational queues or staff names
    pub_overview = client.get("/api/v1/analytics/overview", headers=citizen_headers).json()
    assert pub_overview["access_scope"] == "public"
    assert pub_overview["kpis"]["pending_inspections"] is None
    assert pub_overview["kpis"]["open_work_orders"] is None

    pub_reports = client.get("/api/v1/analytics/reports", headers=citizen_headers).json()
    assert pub_reports["restricted"] is True
    assert pub_reports["items"] == []

    pub_activities = client.get("/api/v1/analytics/activities").json()
    for ev in pub_activities["events"]:
        assert ev["actor_name"] is None
        assert ev["action"] in ("dataset_ingested", "work_order_verified")

    # Maintenance sees work orders & overdue tasks, but not citizen report descriptions
    maint_wo = client.get(
        "/api/v1/analytics/maintenance?locality=Indiranagar%20Test%20Ward",
        headers=maint_headers,
    ).json()
    assert maint_wo["restricted"] is False
    assert maint_wo["summary"]["open"] == 1
    assert len(maint_wo["overdue_tasks"]) == 1

    maint_rep = client.get("/api/v1/analytics/reports", headers=maint_headers).json()
    assert maint_rep["restricted"] is True

    # Admin sees full reports table with sorting, search, pagination, and actor names
    admin_rep = client.get(
        "/api/v1/analytics/reports?locality=Indiranagar%20Test%20Ward&include_simulated=false",
        headers=admin_headers,
    ).json()
    assert admin_rep["restricted"] is False
    assert admin_rep["summary"]["overdue_reports"] == 1
    assert len(admin_rep["items"]) == 1
    assert admin_rep["items"][0]["is_overdue"] is True

    admin_act = client.get("/api/v1/analytics/activities", headers=admin_headers).json()
    assert admin_act["staff_visibility"] is True
    assert any(ev["actor_name"] == "Test Admin" for ev in admin_act["events"])


def test_charts_and_environmental_attention_honesty(client: TestClient, seeded_analytics_data):
    # Native vs non-native keeps unverified taxa separate
    pop = client.get(
        "/api/v1/analytics/tree-population?locality=Malleswaram%20Test%20Ward&include_simulated=false"
    ).json()
    assert pop["native_distribution"]["unverified_count"] == 1
    assert pop["native_distribution"]["verified_taxonomy_count"] == 0
    assert pop["crown_measured_count"] == 0
    assert pop["crown_density_distribution"] == []

    # Health distribution preserves "Not recorded" instead of pretending healthy
    health = client.get(
        "/api/v1/analytics/health-distribution?locality=Malleswaram%20Test%20Ward&include_simulated=false"
    ).json()
    assert health["missing_count"] == 1
    assert health["distribution"][0]["status"] == "Not recorded"

    # Environmental attention does not misclassify missing data as unhealthy
    env = client.get(
        "/api/v1/analytics/environmental-attention?locality=Malleswaram%20Test%20Ward&include_simulated=false"
    ).json()
    assert len(env["localities"]) == 1
    loc = env["localities"][0]
    assert loc["classification"] == "Insufficient coverage — field survey recommended"
    assert "data_coverage" in loc
    assert len(loc["data_gaps"]) >= 2

    # Map preview returns real GeoJSON points
    admin_headers = _make_auth_header(seeded_analytics_data["admin"])
    mp = client.get(
        "/api/v1/analytics/map-preview?locality=Indiranagar%20Test%20Ward&include_simulated=false",
        headers=admin_headers,
    ).json()
    assert len(mp["trees"]["features"]) == 1
    assert len(mp["reports"]["features"]) == 1
    assert len(mp["inspections"]["features"]) == 1
