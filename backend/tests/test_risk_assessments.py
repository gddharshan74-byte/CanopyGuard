import uuid
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import Base, engine, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models import (
    AuditLog,
    CaseWorkflow,
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
    FieldInspection,
    InspectionTask,
    ReportStatus,
    RiskAssessmentRecord,
    Tree,
    User,
    UserRole,
)


@pytest.fixture()
def db_session():
    connection = engine.connect()
    transaction = connection.begin()
    Base.metadata.create_all(bind=connection)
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


def _auth(user: User) -> dict:
    return {"Authorization": f"Bearer {create_access_token(subject=user.email, role=user.role.value)}"}


@pytest.fixture()
def risk_fixture(db_session: Session):
    suffix = uuid.uuid4().hex[:6]
    coordinator = User(
        email=f"p7-coord-{suffix}@canopyguard.local",
        full_name="P7 Coordinator",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.COORDINATOR,
    )
    inspector = User(
        email=f"p7-insp-{suffix}@canopyguard.local",
        full_name="P7 Inspector",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    citizen = User(
        email=f"p7-cit-{suffix}@canopyguard.local",
        full_name="P7 Citizen",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    db_session.add_all([coordinator, inspector, citizen])
    db_session.flush()

    release = DatasetRelease(
        name=f"P7 Census {suffix}",
        version="7.0.0",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        source_authority="BBMP",
        source_format="geojson",
        is_simulated=False,
    )
    db_session.add(release)
    db_session.flush()

    tree = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"P7-TR-{suffix}",
        species_scientific="Ficus benghalensis",
        species_common="Banyan",
        ward_name="Malleshwaram",
        locality="8th Cross",
        latitude=13.0031,
        longitude=77.5643,
        height_m=18.5,
        girth_cm=240.0,
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    db_session.add(tree)
    db_session.flush()

    report = CitizenReport(
        reference_code=f"CG-P7-{suffix}",
        tree_id=tree.id,
        reporter_user_id=citizen.id,
        category="leaning_trunk",
        description="Heavy lean over pedestrian bus shelter",
        latitude=13.00315,
        longitude=77.56435,
        ward_name="Malleshwaram",
        status=ReportStatus.INSPECTED,
        priority="high",
    )
    db_session.add(report)
    db_session.flush()

    wf = CaseWorkflow(
        report_id=report.id,
        assigned_officer_id=coordinator.id,
        internal_status="awaiting_risk_review",
        priority_score=80,
        priority_reasons=["Leaning trunk over bus shelter"],
    )
    db_session.add(wf)

    fi = FieldInspection(
        tree_id=tree.id,
        report_id=report.id,
        inspector_id=inspector.id,
        inspection_notes="Cracked basal collar and soil heaving adjacent to busy junction",
        trunk_condition="crack_or_decay",
        root_zone_condition="heaving_or_exposed",
        canopy_dieback_pct=35.0,
        lean_angle_deg=26.0,
        pest_or_disease_signs=True,
        target_occupancy="critical_corridor",
        inspected_at=datetime.now(timezone.utc),
    )
    db_session.add(fi)
    db_session.flush()

    task = InspectionTask(
        task_reference=f"INSP-P7-{suffix}",
        report_id=report.id,
        tree_id=tree.id,
        inspector_id=inspector.id,
        assigned_by_id=coordinator.id,
        status="awaiting_risk_assessment",
        field_inspection_id=fi.id,
    )
    db_session.add(task)
    db_session.commit()

    return {
        "coordinator": coordinator,
        "inspector": inspector,
        "citizen": citizen,
        "tree": tree,
        "report": report,
        "workflow": wf,
        "fi": fi,
        "task": task,
    }


def test_risk_dashboard_permissions_and_unassessed_separation(client: TestClient, risk_fixture: dict):
    citizen = risk_fixture["citizen"]
    inspector = risk_fixture["inspector"]
    fi = risk_fixture["fi"]

    # Citizens cannot access internal structural risk assessment workspace
    assert client.get("/api/v1/risk-assessments", headers=_auth(citizen)).status_code == 403

    # Unassessed inspection shows up as pending / not_assessed (never classified as low risk)
    r_queue = client.get(
        f"/api/v1/risk-assessments?inspection_id={fi.id}",
        headers=_auth(inspector),
    )
    assert r_queue.status_code == 200
    data = r_queue.json()
    assert data["kpis"]["pending_assessments"] >= 1
    assert len(data["items"]) == 1
    assert data["items"][0]["risk_tier"] == "not_assessed"
    assert data["items"][0]["assessment_status"] == "pending_assessment"


def test_risk_calculation_boundaries_history_review_and_reinspection(
    client: TestClient,
    db_session: Session,
    risk_fixture: dict,
):
    coordinator = risk_fixture["coordinator"]
    inspector = risk_fixture["inspector"]
    fi = risk_fixture["fi"]
    tree = risk_fixture["tree"]
    report = risk_fixture["report"]
    task = risk_fixture["task"]

    # Invalid draft target must return 404
    r_bad_create = client.post(
        "/api/v1/risk-assessments",
        headers=_auth(inspector),
        json={"inspection_id": str(uuid.uuid4())},
    )
    assert r_bad_create.status_code == 404

    # 1. Invalid inputs rejected
    r_bad_enum = client.post(
        f"/api/v1/risk-assessments/{fi.id}/calculate",
        headers=_auth(inspector),
        json={"trunk_condition": "invented_defect"},
    )
    assert r_bad_enum.status_code == 400

    r_missing_v2 = client.post(
        f"/api/v1/risk-assessments/{fi.id}/calculate",
        headers=_auth(inspector),
        json={"methodology_version": "Bengaluru-Urban-Forest-Manual-v2-Table", "height_factor": 2},
    )
    assert r_missing_v2.status_code == 400

    # 2. Valid v1 calculation using verified inspection inputs
    r_calc_v1 = client.post(
        f"/api/v1/risk-assessments/{fi.id}/calculate",
        headers=_auth(inspector),
        json={"methodology_version": "Bengaluru-Urban-Forest-Manual-v1"},
    )
    assert r_calc_v1.status_code == 200
    v1 = r_calc_v1.json()
    assert v1["methodology_version"] == "Bengaluru-Urban-Forest-Manual-v1"
    assert v1["failure_likelihood_score"] == 5
    assert v1["impact_severity_score"] == 4
    assert v1["target_rating_score"] == 5
    assert v1["composite_risk_score"] == 25
    assert v1["risk_tier"] == "critical"
    rec_v1_id = v1["assessment_id"]

    # 3. Unclassified boundary value == 30 under v2-Table returns manual classification review
    r_calc_boundary = client.post(
        f"/api/v1/risk-assessments/{rec_v1_id}/calculate",
        headers=_auth(inspector),
        json={
            "methodology_version": "Bengaluru-Urban-Forest-Manual-v2-Table",
            "height_factor": 2,
            "parts_likely_to_fail_rating": 3,
            "probability_of_failure_rating": 5,
            "target_hazard_factor": 1,
        },
    )
    assert r_calc_boundary.status_code == 200
    b_res = r_calc_boundary.json()
    assert b_res["composite_risk_score"] == 30
    assert b_res["risk_tier"] == "manual_classification_review"
    assert b_res["requires_manual_review"] is True
    rec_boundary_id = b_res["assessment_id"]

    # 4. Very High score (>50) calculation preserves earlier records as superseded
    r_calc_v2 = client.post(
        f"/api/v1/risk-assessments/{rec_boundary_id}/calculate",
        headers=_auth(inspector),
        json={
            "methodology_version": "Bengaluru-Urban-Forest-Manual-v2-Table",
            "height_factor": 3,
            "parts_likely_to_fail_rating": 4,
            "probability_of_failure_rating": 5,
            "target_hazard_factor": 1,
        },
    )
    assert r_calc_v2.status_code == 200
    v2 = r_calc_v2.json()
    assert v2["composite_risk_score"] == 60
    assert v2["risk_tier"] == "very_high"
    rec_v2_id = v2["assessment_id"]

    all_tree_records = (
        db_session.query(RiskAssessmentRecord)
        .filter(RiskAssessmentRecord.tree_id == tree.id)
        .all()
    )
    assert len(all_tree_records) == 3
    assert sum(1 for r in all_tree_records if r.assessment_status == "superseded") == 2
    assert sum(1 for r in all_tree_records if r.is_active) == 1

    # 5. Explanation endpoint returns formula + safety disclaimer
    r_exp = client.get(f"/api/v1/risk-assessments/{rec_v2_id}/explanation", headers=_auth(inspector))
    assert r_exp.status_code == 200
    assert "60" in r_exp.json()["formula"]
    assert "does not independently certify structural safety" in r_exp.json()["safety_disclaimer"]

    # 6. Inspector cannot approve assessment; Coordinator approves -> CaseWorkflow awaiting_decision
    r_insp_rev = client.post(
        f"/api/v1/risk-assessments/{rec_v2_id}/review",
        headers=_auth(inspector),
        json={"decision": "approve", "review_notes": "Attempted self-approval"},
    )
    assert r_insp_rev.status_code == 403

    r_coord_rev = client.post(
        f"/api/v1/risk-assessments/{rec_v2_id}/review",
        headers=_auth(coordinator),
        json={"decision": "approve", "review_notes": "Verified structural split and corridor target exposure"},
    )
    assert r_coord_rev.status_code == 200
    assert r_coord_rev.json()["review_status"] == "approved"

    wf = db_session.query(CaseWorkflow).filter(CaseWorkflow.report_id == report.id).first()
    assert wf.internal_status == "awaiting_decision"

    # 7. Request reinspection sends task back to Page 6 as returned
    r_reinsp = client.post(
        f"/api/v1/risk-assessments/{rec_v2_id}/request-reinspection",
        headers=_auth(coordinator),
        json={"reason": "Verify subterranean root flare extent after de-silting"},
    )
    assert r_reinsp.status_code == 200
    db_session.refresh(task)
    assert task.status == "returned"
    db_session.refresh(wf)
    assert wf.internal_status == "inspection_assigned"

    # 8. Page 1 overview analytics picks up high/very_high assessment + AuditLog persisted
    r_overview = client.get("/api/v1/analytics/overview", headers=_auth(coordinator))
    assert r_overview.status_code == 200
    assert r_overview.json()["kpis"]["high_priority_risk_assessments"] >= 1
    assert db_session.query(AuditLog).filter(AuditLog.action == "risk_assessment_calculated").count() >= 3
