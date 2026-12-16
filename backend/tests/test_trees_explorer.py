import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine, get_db
from app.core.security import create_access_token, get_password_hash
from app.main import app
from app.models import (
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
    FieldInspection,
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


def _auth_headers(user: User) -> dict:
    token = create_access_token(subject=user.email, role=user.role.value)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def seeded_trees_fixture(db_session: Session):
    now = datetime.now(timezone.utc)
    suffix = uuid.uuid4().hex[:6]

    coordinator = User(
        email=f"p3-coord-{suffix}@canopyguard.local",
        full_name="P3 Coordinator",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.COORDINATOR,
    )
    citizen_a = User(
        email=f"p3-cit-a-{suffix}@canopyguard.local",
        full_name="Citizen A",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    citizen_b = User(
        email=f"p3-cit-b-{suffix}@canopyguard.local",
        full_name="Citizen B",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.CITIZEN,
    )
    inspector = User(
        email=f"p3-insp-{suffix}@canopyguard.local",
        full_name="P3 Inspector",
        hashed_password=get_password_hash("TestPass!2026"),
        role=UserRole.INSPECTOR,
    )
    db_session.add_all([coordinator, citizen_a, citizen_b, inspector])
    db_session.flush()

    release = DatasetRelease(
        name=f"BBMP Pilot Census {suffix}",
        version="3.0.0-pilot",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        source_authority="BBMP Forest Cell",
        source_date="2026-11-15",
        source_format="geojson",
        record_count=3,
        valid_count=3,
        duplicate_count=0,
        invalid_count=0,
        is_simulated=False,
        is_active=True,
    )
    db_session.add(release)
    db_session.flush()

    t1 = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"BBMP-HNG-{suffix}",
        species_scientific="Pongamia pinnata",
        species_common="Honge",
        ward_name="Indiranagar",
        locality="100ft Road",
        latitude=12.9784,
        longitude=77.6408,
        height_m=12.0,
        girth_cm=140.0,
        canopy_diameter_m=8.0,
        health_status="Good",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    t2 = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"BBMP-TAB-{suffix}",
        species_scientific="Tabebuia rosea",
        species_common="Pink Trumpet",
        ward_name="Jayanagar",
        locality="4th Block",
        latitude=12.9255,
        longitude=77.5831,
        height_m=9.5,
        girth_cm=90.0,
        canopy_diameter_m=None,
        health_status="Moderate",
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    t3 = Tree(
        dataset_release_id=release.id,
        external_tree_id=f"BBMP-UNK-{suffix}",
        species_scientific=None,
        species_common="Unidentified Sapling",
        ward_name="Jayanagar",
        locality="3rd Block",
        latitude=12.9280,
        longitude=77.5850,
        height_m=None,
        girth_cm=None,
        canopy_diameter_m=None,
        health_status=None,
        provenance_type=DataProvenanceType.OFFICIAL_SOURCE,
        is_simulated=False,
    )
    db_session.add_all([t1, t2, t3])
    db_session.flush()

    report = CitizenReport(
        reference_code=f"CG-P3{suffix[:4].upper()}",
        tree_id=t1.id,
        reporter_user_id=citizen_a.id,
        category="leaning_or_damaged_branch",
        description="Private citizen report text with phone/location context",
        latitude=t1.latitude,
        longitude=t1.longitude,
        ward_name=t1.ward_name,
        status=ReportStatus.INSPECTED,
        priority="high",
        evidence_urls=["https://example.org/evidence-1.jpg"],
        is_simulated=False,
        created_at=now - timedelta(days=2),
    )
    db_session.add(report)
    db_session.flush()

    insp = FieldInspection(
        tree_id=t1.id,
        report_id=report.id,
        inspector_id=inspector.id,
        inspection_notes="Primary limb overhang over footpath",
        trunk_condition="minor_cavity",
        root_zone_condition="stable",
        canopy_dieback_pct=15.0,
        lean_angle_deg=12.0,
        pest_or_disease_signs=False,
        target_occupancy="high",
        inspected_at=now - timedelta(days=1),
    )
    db_session.add(insp)
    db_session.flush()

    risk = RiskAssessment(
        inspection_id=insp.id,
        assessor_id=inspector.id,
        failure_likelihood_score=3,
        impact_severity_score=3,
        target_rating_score=4,
        composite_risk_score=13,
        risk_tier="high",
        recommended_action="Crown reduction within 7 days",
        factor_breakdown={"trunk_score": 2, "root_zone_score": 1},
    )
    db_session.add(risk)
    db_session.flush()

    wo = WorkOrder(
        tree_id=t1.id,
        report_id=report.id,
        risk_assessment_id=risk.id,
        title="Crown clearance pruning",
        action_type="crown_pruning",
        instructions="Internal crew instruction: coordinate BESCOM clearance",
        status=WorkOrderStatus.OPEN,
    )
    db_session.add(wo)
    db_session.flush()

    return {
        "suffix": suffix,
        "coordinator": coordinator,
        "citizen_a": citizen_a,
        "citizen_b": citizen_b,
        "inspector": inspector,
        "t1": t1,
        "t2": t2,
        "t3": t3,
        "report": report,
        "insp": insp,
        "wo": wo,
    }


def test_tree_explorer_search_filters_sort_pagination_and_compare(
    client: TestClient, seeded_trees_fixture
):
    suffix = seeded_trees_fixture["suffix"]
    t1 = seeded_trees_fixture["t1"]
    t2 = seeded_trees_fixture["t2"]

    # 1. Search by official tree ID
    res_id = client.get(f"/api/v1/trees/explorer?q=BBMP-HNG-{suffix}&include_simulated=false")
    assert res_id.status_code == 200
    data_id = res_id.json()
    assert data_id["pagination"]["total_items"] == 1
    assert data_id["items"][0]["id"] == str(t1.id)
    assert data_id["items"][0]["native_status"] == "Native"
    assert data_id["items"][0]["report_count"] == 1
    assert data_id["items"][0]["latest_risk_tier"] == "high"
    assert data_id["items"][0]["latest_maintenance_status"] == "open"

    # 2. Search by species + combined filter (ward + native_status)
    res_sp = client.get(
        "/api/v1/trees/explorer?species=Tabebuia&ward_name=Jayanagar&native_status=Non-native&include_simulated=false"
    )
    assert res_sp.status_code == 200
    assert res_sp.json()["pagination"]["total_items"] == 1
    assert res_sp.json()["items"][0]["id"] == str(t2.id)

    # 3. Missing health filter
    res_missing = client.get(
        f"/api/v1/trees/explorer?q={suffix}&health_status=Not%20recorded&include_simulated=false"
    )
    assert res_missing.status_code == 200
    assert res_missing.json()["pagination"]["total_items"] == 1

    # 4. Pagination check (page_size=2 across 3 seeded official trees)
    p1 = client.get(
        f"/api/v1/trees/explorer?q={suffix}&include_simulated=false&page=1&page_size=2&sort_by=external_tree_id&sort_dir=asc"
    ).json()
    p2 = client.get(
        f"/api/v1/trees/explorer?q={suffix}&include_simulated=false&page=2&page_size=2&sort_by=external_tree_id&sort_dir=asc"
    ).json()
    assert p1["pagination"]["total_pages"] == 2
    assert len(p1["items"]) == 2
    assert len(p2["items"]) == 1

    # 5. Compare trees excludes fields missing on t2 (canopy_diameter_m is None on t2)
    cmp_res = client.get(f"/api/v1/trees/compare?ids={t1.id},{t2.id}")
    assert cmp_res.status_code == 200
    field_keys = [f["key"] for f in cmp_res.json()["comparable_fields"]]
    assert "height_m" in field_keys
    assert "girth_cm" in field_keys
    assert "canopy_diameter_m" not in field_keys


def test_tree_profile_privacy_and_export_permissions(
    client: TestClient, seeded_trees_fixture
):
    t1 = seeded_trees_fixture["t1"]
    t3 = seeded_trees_fixture["t3"]
    coord = seeded_trees_fixture["coordinator"]
    cit_a = seeded_trees_fixture["citizen_a"]
    cit_b = seeded_trees_fixture["citizen_b"]

    # Export requires auth
    assert client.get("/api/v1/trees/export").status_code == 401
    exp_res = client.get(
        f"/api/v1/trees/export?q={seeded_trees_fixture['suffix']}",
        headers=_auth_headers(coord),
    )
    assert exp_res.status_code == 200
    assert "BBMP-HNG-" in exp_res.text

    # Profile retrieval includes dataset metadata and missing-attribute honesty
    prof_t3 = client.get(f"/api/v1/trees/{t3.id}").json()
    assert prof_t3["height_m"] is None
    assert prof_t3["health_status"] is None
    assert prof_t3["native_status"] == "Unverified taxonomy"

    # Citizen B cannot see Citizen A's private report description or evidence_urls
    rep_b = client.get(f"/api/v1/trees/{t1.id}/reports", headers=_auth_headers(cit_b)).json()
    assert rep_b["restricted_private_details"] is True
    assert rep_b["items"][0]["description"] is None
    assert rep_b["items"][0]["evidence_urls"] is None

    # Citizen A (author) and Coordinator can see their report details
    rep_a = client.get(f"/api/v1/trees/{t1.id}/reports", headers=_auth_headers(cit_a)).json()
    assert rep_a["items"][0]["description"] is not None

    # Inspections restricted for Citizen, visible for Coordinator
    insp_cit = client.get(f"/api/v1/trees/{t1.id}/inspections", headers=_auth_headers(cit_b)).json()
    assert insp_cit["restricted"] is True
    assert insp_cit["items"] == []

    insp_coord = client.get(f"/api/v1/trees/{t1.id}/inspections", headers=_auth_headers(coord)).json()
    assert insp_coord["restricted"] is False
    assert insp_coord["items"][0]["risk_assessment"]["risk_tier"] == "high"

    # Work order internal instructions hidden from public, shown to staff
    wo_pub = client.get(f"/api/v1/trees/{t1.id}/work-orders").json()
    assert wo_pub["restricted_details"] is True
    assert wo_pub["items"][0]["instructions"] is None

    wo_coord = client.get(f"/api/v1/trees/{t1.id}/work-orders", headers=_auth_headers(coord)).json()
    assert wo_coord["restricted_details"] is False
    assert "BESCOM" in wo_coord["items"][0]["instructions"]

    # Environment includes explicit limitation notice
    env = client.get(f"/api/v1/trees/{t1.id}/environment").json()
    assert "NOT direct measurements" in env["limitation_notice"]

    # History returns chronological events & immutable snapshot
    hist = client.get(f"/api/v1/trees/{t1.id}/history", headers=_auth_headers(coord)).json()
    assert len(hist["snapshots"]) >= 1
    assert any(ev["event_type"] == "citizen_report" for ev in hist["events"])
    assert any(ev["event_type"] == "risk_assessment" for ev in hist["events"])
