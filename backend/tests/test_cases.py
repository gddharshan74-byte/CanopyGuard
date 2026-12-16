import uuid
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import Base, engine, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models import (
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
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
def case_fixture(db_session: Session):
    suffix = uuid.uuid4().hex[:6]
    coordinator = User(
        email=f"p5-coord-{suffix}@canopyguard.local",
        full_name="P5 Coordinator",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.COORDINATOR,
    )
    inspector = User(
        email=f"p5-insp-{suffix}@canopyguard.local",
        full_name="P5 Inspector",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    citizen = User(
        email=f"p5-cit-{suffix}@canopyguard.local",
        full_name="P5 Citizen",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    db_session.add_all([coordinator, inspector, citizen])
    db_session.flush()

    release = DatasetRelease(
        name=f"P5 Census {suffix}",
        version="5.0.0",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        source_authority="BBMP",
        source_format="geojson",
        is_simulated=False,
    )
    db_session.add(release)
    db_session.flush()

    tree = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"P5-TR-{suffix}",
        species_scientific="Pongamia pinnata",
        species_common="Honge",
        ward_name="Indiranagar",
        locality="12th Main",
        latitude=12.9718,
        longitude=77.6412,
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    db_session.add(tree)
    db_session.flush()

    return {
        "suffix": suffix,
        "coordinator": coordinator,
        "inspector": inspector,
        "citizen": citizen,
        "tree": tree,
    }


def test_case_lifecycle_triage_duplicates_assign_and_permissions(
    client: TestClient, case_fixture
):
    coord = case_fixture["coordinator"]
    insp = case_fixture["inspector"]
    cit = case_fixture["citizen"]
    tree = case_fixture["tree"]

    # 1. Citizen submits two nearby reports via Page 4 API
    r1_res = client.post(
        "/api/v1/reports",
        json={
            "tree_id": str(tree.id),
            "category": "leaning_or_damaged_branch",
            "description": "Large branch crack leaning over main bus stop road",
            "latitude": tree.latitude,
            "longitude": tree.longitude,
            "ward_name": "Indiranagar",
        },
        headers=_auth(cit),
    )
    assert r1_res.status_code == 201
    r1 = r1_res.json()

    r2_res = client.post(
        "/api/v1/reports",
        json={
            "category": "leaning_or_damaged_branch",
            "description": "Same leaning branch near Indiranagar bus stop road",
            "latitude": tree.latitude + 0.0001,
            "longitude": tree.longitude + 0.0001,
            "ward_name": "Indiranagar",
        },
        headers=_auth(cit),
    )
    assert r2_res.status_code == 201
    r2 = r2_res.json()

    # 2. Citizen is denied officer case workspace endpoints
    assert client.get("/api/v1/cases", headers=_auth(cit)).status_code == 403
    assert client.get("/api/v1/cases/analytics/overview", headers=_auth(cit)).status_code == 403
    assert client.post(
        f"/api/v1/reports/{r1['id']}/notes",
        json={"content": "Should fail"},
        headers=_auth(cit),
    ).status_code == 403

    # 3. Coordinator checks inbox, overview, and priority explanation
    queue = client.get(f"/api/v1/cases?q={r1['reference_code']}", headers=_auth(coord)).json()
    assert queue["pagination"]["total_items"] == 1
    row = queue["items"][0]
    assert row["internal_status"] == "submitted"
    assert row["operational_priority"] in ("high", "critical")
    assert len(row["priority_reasons"]) >= 2

    ov = client.get("/api/v1/cases/analytics/overview?locality=Indiranagar", headers=_auth(coord)).json()
    assert ov["newly_submitted"] >= 2

    # 4. Detail detects candidate duplicate and unmatched nearby tree for r2
    d2 = client.get(f"/api/v1/reports/{r2['id']}", headers=_auth(coord)).json()
    assert any(c["report_id"] == r1["id"] for c in d2["duplicate_candidates"])
    assert any(nt["tree_id"] == str(tree.id) for nt in d2["nearby_trees"])

    # Manual duplicate confirmation retains original report r2 in DB
    dup_res = client.post(
        f"/api/v1/reports/{r2['id']}/duplicate",
        json={"target_report_id": r1["id"], "action": "confirm_duplicate", "reason": "Same limb"},
        headers=_auth(coord),
    )
    assert dup_res.status_code == 200
    assert dup_res.json()["internal_status"] == "duplicate_confirmed"
    assert client.get(f"/api/v1/track/{r2['reference_code']}").status_code == 200

    # 5. Private internal note stays invisible in public /track
    note_res = client.post(
        f"/api/v1/reports/{r1['id']}/notes",
        json={"content": "CONFIDENTIAL OFFICER NOTE: check BESCOM cable clearance"},
        headers=_auth(coord),
    )
    assert note_res.status_code == 201
    track_r1 = client.get(f"/api/v1/track/{r1['reference_code']}").json()
    assert "CONFIDENTIAL OFFICER NOTE" not in str(track_r1)

    # 6. Illegal transition rejected (submitted -> closed directly is not allowed)
    bad_tr = client.patch(
        f"/api/v1/reports/{r1['id']}/status",
        json={"internal_status": "closed"},
        headers=_auth(coord),
    )
    assert bad_tr.status_code == 400

    # Legal transition: submitted -> under_review -> ready_for_inspection
    assert (
        client.patch(
            f"/api/v1/reports/{r1['id']}/status",
            json={"internal_status": "under_review"},
            headers=_auth(coord),
        ).status_code
        == 200
    )

    # 7. Assigning inspection creates real InspectionTask and updates public status
    assign_res = client.post(
        f"/api/v1/reports/{r1['id']}/assign",
        json={
            "inspector_id": str(insp.id),
            "inspection_type": "structural_hazard",
            "jurisdiction": "Indiranagar",
            "instructions": "Measure lean angle and crown split",
        },
        headers=_auth(coord),
    )
    assert assign_res.status_code == 201
    assert assign_res.json()["tree_id"] == str(tree.id)

    track_after_assign = client.get(f"/api/v1/track/{r1['reference_code']}").json()
    assert track_after_assign["status"] == "inspection_scheduled"

    # 8. Officer decision creates linked WorkOrder
    dec_res = client.post(
        f"/api/v1/reports/{r1['id']}/decision",
        json={
            "decision_outcome": "approve_intervention",
            "approved_intervention": "crown_reduction",
            "reasoning": "Approved lateral limb reduction after site review",
            "responsible_team": "BBMP East Arborist Crew",
            "create_work_order": True,
        },
        headers=_auth(coord),
    )
    assert dec_res.status_code == 200
    assert dec_res.json()["work_order_id"] is not None

    # 9. Audit activity reflects recorded events
    act = client.get(f"/api/v1/reports/{r1['id']}/activity", headers=_auth(coord)).json()
    assert len(act) >= 3
