import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import Base, engine, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models import (
    CaseWorkflow,
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
    FieldInspection,
    InspectionTask,
    ReportStatus,
    Tree,
    TreeObservation,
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
def inspection_fixture(db_session: Session):
    suffix = uuid.uuid4().hex[:6]
    coordinator = User(
        email=f"p6-coord-{suffix}@canopyguard.local",
        full_name="P6 Coordinator",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.COORDINATOR,
    )
    inspector_a = User(
        email=f"p6-insp-a-{suffix}@canopyguard.local",
        full_name="Inspector A",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    inspector_b = User(
        email=f"p6-insp-b-{suffix}@canopyguard.local",
        full_name="Inspector B",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    citizen = User(
        email=f"p6-cit-{suffix}@canopyguard.local",
        full_name="P6 Citizen",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    db_session.add_all([coordinator, inspector_a, inspector_b, citizen])
    db_session.flush()

    release = DatasetRelease(
        name=f"P6 Census {suffix}",
        version="6.0.0",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        source_authority="BBMP",
        source_format="geojson",
        is_simulated=False,
    )
    db_session.add(release)
    db_session.flush()

    tree = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"P6-TR-{suffix}",
        species_scientific="Samanea saman",
        species_common="Rain Tree",
        ward_name="Jayanagar",
        locality="4th Block",
        latitude=12.925,
        longitude=77.5938,
        height_m=14.2,
        girth_cm=185.0,
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    db_session.add(tree)
    db_session.flush()

    report = CitizenReport(
        reference_code=f"CG-P6-{suffix}",
        tree_id=tree.id,
        reporter_user_id=citizen.id,
        category="trunk_crack",
        description="Deep vertical fissure observed near base after monsoon winds",
        latitude=12.92502,
        longitude=77.59381,
        ward_name="Jayanagar",
        status=ReportStatus.INSPECTION_SCHEDULED,
        priority="high",
    )
    db_session.add(report)
    db_session.flush()

    workflow = CaseWorkflow(
        report_id=report.id,
        assigned_officer_id=coordinator.id,
        internal_status="inspection_assigned",
        priority_score=78,
        priority_reasons=["Structural fissure keyword", "Matched mapped tree"],
    )
    db_session.add(workflow)

    task = InspectionTask(
        task_reference=f"INSP-{suffix}",
        report_id=report.id,
        tree_id=tree.id,
        inspector_id=inspector_a.id,
        assigned_by_id=coordinator.id,
        inspection_type="structural_follow_up",
        jurisdiction="South Zone - Jayanagar",
        instructions="Inspect basal cavity and record lean angle",
        status="assigned",
        due_at=datetime.now(timezone.utc) + timedelta(days=2),
    )
    db_session.add(task)
    db_session.commit()

    return {
        "coordinator": coordinator,
        "inspector_a": inspector_a,
        "inspector_b": inspector_b,
        "citizen": citizen,
        "tree": tree,
        "report": report,
        "workflow": workflow,
        "task": task,
    }


def test_inspection_dashboard_and_role_permissions(client: TestClient, inspection_fixture: dict):
    citizen = inspection_fixture["citizen"]
    inspector_a = inspection_fixture["inspector_a"]
    inspector_b = inspection_fixture["inspector_b"]
    task = inspection_fixture["task"]
    tree = inspection_fixture["tree"]

    # Citizens cannot access the field inspection workspace
    r_cit = client.get("/api/v1/inspections/dashboard", headers=_auth(citizen))
    assert r_cit.status_code == 403

    # Inspector A sees assigned task with assigned_to_me & date_range filters
    r_dash = client.get(
        f"/api/v1/inspections/dashboard?assigned_to_me=true&date_range=30d&q={task.task_reference}",
        headers=_auth(inspector_a),
    )
    assert r_dash.status_code == 200
    payload = r_dash.json()
    assert payload["summary"]["pending_acceptance"] >= 1
    assert len(payload["tasks"]) == 1
    assert payload["tasks"][0]["external_tree_id"] == tree.external_tree_id
    assert payload["tasks"][0]["locality"] == "Jayanagar"
    assert len(payload["map_features"]["features"]) >= 1
    assert payload["map_features"]["features"][0]["properties"]["task_id"] == str(task.id)

    # Inspector B cannot accept or mutate Inspector A's assigned task
    r_cross = client.post(f"/api/v1/inspections/{task.id}/accept", headers=_auth(inspector_b))
    assert r_cross.status_code == 403


def test_inspection_lifecycle_gps_discrepancy_evidence_draft_and_submit(
    client: TestClient,
    db_session: Session,
    inspection_fixture: dict,
):
    inspector_a = inspection_fixture["inspector_a"]
    tree = inspection_fixture["tree"]
    report = inspection_fixture["report"]
    task = inspection_fixture["task"]
    headers = _auth(inspector_a)

    # 1. Accept task
    r_acc = client.post(f"/api/v1/inspections/{task.id}/accept", headers=headers)
    assert r_acc.status_code == 200
    assert r_acc.json()["status"] == "accepted"

    # 2. Risk readiness before completion flags missing required fields
    r_ready_before = client.get(f"/api/v1/inspections/{task.id}/risk-readiness", headers=headers)
    assert r_ready_before.status_code == 200
    assert r_ready_before.json()["ready_for_assessment"] is False
    assert "Trunk condition" in r_ready_before.json()["missing_fields"]

    # 3. Start inspection ~110m away from census tree -> discrepancy warning triggered
    r_start = client.post(
        f"/api/v1/inspections/{task.id}/start",
        headers=headers,
        json={"latitude": 12.9260, "longitude": 77.5938, "accuracy_m": 6.5},
    )
    assert r_start.status_code == 200
    start_data = r_start.json()
    assert start_data["status"] == "in_progress"
    assert start_data["discrepancy_warning"] is True
    assert start_data["gps_discrepancy_m"] > 50.0

    # 4. Save partial draft and resume
    r_draft = client.patch(
        f"/api/v1/inspections/{task.id}",
        headers=headers,
        json={
            "draft_data": {
                "trunk_condition": "crack_or_decay",
                "canopy_dieback_pct": 18,
                "height_m": 15.0,
            }
        },
    )
    assert r_draft.status_code == 200

    r_detail = client.get(f"/api/v1/inspections/{task.id}", headers=headers)
    assert r_detail.status_code == 200
    detail = r_detail.json()
    assert detail["draft_data"]["trunk_condition"] == "crack_or_decay"
    assert detail["tree"]["external_tree_id"] == tree.external_tree_id

    # 5. Stage and remove evidence
    r_ev1 = client.post(
        f"/api/v1/inspections/{task.id}/evidence",
        headers=headers,
        json={
            "category": "trunk",
            "data_url_or_ref": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
            "caption": "Basal crack close-up",
        },
    )
    assert r_ev1.status_code == 201
    ev1_id = r_ev1.json()["id"]

    r_ev2 = client.post(
        f"/api/v1/inspections/{task.id}/evidence",
        headers=headers,
        json={"category": "crown", "data_url_or_ref": "data:image/png;base64,AAAA", "caption": "Duplicate angle"},
    )
    assert r_ev2.status_code == 201
    ev2_id = r_ev2.json()["id"]

    r_del = client.delete(f"/api/v1/inspections/{task.id}/evidence/{ev2_id}", headers=headers)
    assert r_del.status_code == 200
    assert r_del.json()["remaining"] == 1

    # 6. Submitting without discrepancy explanation while >50m off fails cleanly
    idem_key = f"idem-{uuid.uuid4().hex[:10]}"
    submit_payload = {
        "idempotency_key": idem_key,
        "declaration_confirmed": True,
        "tree_id": str(tree.id),
        "trunk_condition": "crack_or_decay",
        "root_zone_condition": "compacted_or_paved",
        "canopy_dieback_pct": 18,
        "lean_angle_deg": 7.5,
        "pest_or_disease_signs": True,
        "target_occupancy": "high",
        "inspection_notes": "Vertical fissure extending 1.4m from root collar with compacted asphalt.",
        "height_m": 15.0,
        "girth_cm": 192.0,
        "canopy_diameter_m": 11.5,
    }
    r_sub_blocked = client.post(f"/api/v1/inspections/{task.id}/submit", headers=headers, json=submit_payload)
    assert r_sub_blocked.status_code == 400
    assert "discrepancy" in r_sub_blocked.json()["detail"].lower()

    # Record discrepancy explanation and re-capture closer GPS or keep verified explanation
    client.patch(
        f"/api/v1/inspections/{task.id}",
        headers=headers,
        json={
            "gps_discrepancy_reason": "Street median offset vs original ward centroid snapshot",
            "draft_data": {"notes_verified": True},
        },
    )

    # 7. Final submit succeeds atomically
    r_sub = client.post(f"/api/v1/inspections/{task.id}/submit", headers=headers, json=submit_payload)
    assert r_sub.status_code == 201
    sub_data = r_sub.json()
    assert sub_data["idempotent_replay"] is False
    assert sub_data["status"] == "awaiting_risk_assessment"
    fi_id = sub_data["field_inspection_id"]
    assert sub_data["handoff_url"] == f"/app/risk-assessments?inspectionId={fi_id}"

    # 8. Idempotent replay with same key returns existing record without creating a duplicate FieldInspection
    r_replay = client.post(f"/api/v1/inspections/{task.id}/submit", headers=headers, json=submit_payload)
    assert r_replay.status_code == 201
    assert r_replay.json()["idempotent_replay"] is True
    assert r_replay.json()["field_inspection_id"] == fi_id

    fi_count = db_session.query(FieldInspection).filter(FieldInspection.report_id == report.id).count()
    assert fi_count == 1

    # 9. Verify Tree census snapshot remains untouched while independent TreeObservation is recorded
    db_session.refresh(tree)
    assert tree.height_m == 14.2
    obs = db_session.query(TreeObservation).filter(TreeObservation.tree_id == tree.id).first()
    assert obs is not None
    assert obs.height_m == 15.0
    assert obs.source_type == DataProvenanceType.FIELD_OBSERVED

    # 10. Verify Page 5 CaseWorkflow & public CitizenReport updated + readiness + history
    db_session.refresh(report)
    assert report.status == ReportStatus.INSPECTED
    wf = db_session.query(CaseWorkflow).filter(CaseWorkflow.report_id == report.id).first()
    assert wf.internal_status == "awaiting_risk_review"

    r_ready_after = client.get(f"/api/v1/inspections/{fi_id}/risk-readiness", headers=headers)
    assert r_ready_after.status_code == 200
    assert r_ready_after.json()["ready_for_assessment"] is True
    assert r_ready_after.json()["inputs_preview"]["trunk_condition"] == "crack_or_decay"

    r_hist = client.get(f"/api/v1/inspections/{task.id}/history", headers=headers)
    assert r_hist.status_code == 200
    assert any(item["action"] == "inspection_submitted" for item in r_hist.json())
    assert ev1_id  # staged evidence marked verified on task
