import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, inspect, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import (
    AuditLog,
    CaseWorkflow,
    CitizenReport,
    DataProvenanceType,
    FieldInspection,
    InspectionTask,
    ReportStatus,
    RiskAssessment,
    Tree,
    TreeObservation,
    User,
    UserRole,
)
from app.schemas import (
    InspectionDashboardOut,
    InspectionDraftPayload,
    InspectionEvidenceCreate,
    InspectionRiskReadinessOut,
    InspectionStartPayload,
    InspectionSubmitPayload,
    InspectionTaskListItemOut,
    PaginationOut,
)
from app.services.cases import haversine_meters

router = APIRouter(prefix="/inspections", tags=["Field Inspections"])

GPS_DISCREPANCY_THRESHOLD_M = 50.0


def _has_table(db: Session, name: str) -> bool:
    return inspect(db.get_bind()).has_table(name)


def _assert_task_access(task: InspectionTask, user: User) -> None:
    if user.role in (UserRole.ADMIN, UserRole.COORDINATOR):
        return
    if task.inspector_id and task.inspector_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This inspection task is assigned to a different inspector",
        )


@router.get("/dashboard", response_model=InspectionDashboardOut)
def get_inspection_dashboard(
    assigned_to_me: bool = False,
    locality: Optional[str] = None,
    status_filter: Optional[str] = None,
    date_range: str = Query("all", pattern="^(all|7d|30d|90d)$"),
    q: Optional[str] = None,
    sort_by: str = Query("created_at", pattern="^(created_at|due_at|status|task_reference)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    if not _has_table(db, "inspection_tasks"):
        return InspectionDashboardOut(
            summary={
                "assigned": 0,
                "pending_acceptance": 0,
                "scheduled": 0,
                "in_progress": 0,
                "completed": 0,
                "awaiting_risk_assessment": 0,
                "returned": 0,
            },
            tasks=[],
            pagination=PaginationOut(page=1, page_size=page_size, total_items=0, total_pages=0),
            available_filters={"localities": [], "statuses": []},
            map_features={"type": "FeatureCollection", "features": []},
        )

    all_tasks = (
        db.query(InspectionTask)
        .options(joinedload(InspectionTask.tree), joinedload(InspectionTask.report))
        .order_by(InspectionTask.created_at.desc())
        .all()
    )

    user_ids = {t.inspector_id for t in all_tasks if t.inspector_id}
    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}

    summary = {
        "assigned": len(all_tasks),
        "pending_acceptance": sum(1 for t in all_tasks if t.status == "assigned"),
        "scheduled": sum(1 for t in all_tasks if t.status in ("accepted", "scheduled")),
        "in_progress": sum(1 for t in all_tasks if t.status == "in_progress"),
        "completed": sum(1 for t in all_tasks if t.status in ("submitted", "awaiting_risk_assessment", "assessment_completed")),
        "awaiting_risk_assessment": sum(1 for t in all_tasks if t.status in ("submitted", "awaiting_risk_assessment")),
        "returned": sum(1 for t in all_tasks if t.status == "returned"),
    }

    enriched: List[InspectionTaskListItemOut] = []
    map_features = []
    localities_set = set()
    statuses_set = set()

    for t in all_tasks:
        loc = (t.tree.ward_name if t.tree else None) or (t.report.ward_name if t.report else None) or t.jurisdiction
        lat = t.gps_latitude or (t.tree.latitude if t.tree else (t.report.latitude if t.report else None))
        lng = t.gps_longitude or (t.tree.longitude if t.tree else (t.report.longitude if t.report else None))
        if loc:
            localities_set.add(loc)
        statuses_set.add(t.status)

        item = InspectionTaskListItemOut(
            id=t.id,
            task_reference=t.task_reference,
            report_id=t.report_id,
            case_reference=t.report.reference_code if t.report else None,
            tree_id=t.tree_id,
            external_tree_id=t.tree.external_tree_id if t.tree else None,
            species_common=t.tree.species_common if t.tree else None,
            locality=loc,
            latitude=lat,
            longitude=lng,
            inspector_id=t.inspector_id,
            inspector_name=users[t.inspector_id].full_name if t.inspector_id and t.inspector_id in users else None,
            inspection_type=t.inspection_type,
            status=t.status,
            priority=t.report.priority if t.report else "normal",
            due_at=t.due_at,
            field_inspection_id=t.field_inspection_id,
            created_at=t.created_at,
        )
        enriched.append(item)

        if lat is not None and lng is not None:
            map_features.append(
                {
                    "type": "Feature",
                    "id": str(t.id),
                    "geometry": {"type": "Point", "coordinates": [lng, lat]},
                    "properties": {
                        "id": str(t.id),
                        "task_id": str(t.id),
                        "task_reference": t.task_reference,
                        "status": t.status,
                        "priority": item.priority,
                        "tree_id": str(t.tree_id) if t.tree_id else None,
                        "external_tree_id": item.external_tree_id,
                        "species_common": item.species_common,
                        "locality": loc,
                    },
                }
            )

    filtered = enriched
    if assigned_to_me:
        filtered = [x for x in filtered if x.inspector_id == current_user.id]
    if locality and locality.lower() != "all":
        filtered = [x for x in filtered if (x.locality or "").lower() == locality.strip().lower()]
    if status_filter and status_filter.lower() != "all":
        filtered = [x for x in filtered if x.status == status_filter.strip().lower()]
    if date_range != "all":
        days = {"7d": 7, "30d": 30, "90d": 90}[date_range]
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        filtered = [
            x
            for x in filtered
            if (x.created_at.replace(tzinfo=timezone.utc) if x.created_at.tzinfo is None else x.created_at) >= cutoff
        ]
    if q and q.strip():
        term = q.strip().lower()
        filtered = [
            x
            for x in filtered
            if term in x.task_reference.lower()
            or (x.case_reference and term in x.case_reference.lower())
            or (x.external_tree_id and term in x.external_tree_id.lower())
            or (x.locality and term in x.locality.lower())
        ]

    reverse = sort_dir == "desc"
    if sort_by == "task_reference":
        filtered.sort(key=lambda x: x.task_reference, reverse=reverse)
    elif sort_by == "status":
        filtered.sort(key=lambda x: x.status, reverse=reverse)
    elif sort_by == "due_at":
        filtered.sort(key=lambda x: x.due_at or datetime.max.replace(tzinfo=timezone.utc), reverse=reverse)
    else:
        filtered.sort(key=lambda x: x.created_at, reverse=reverse)

    total_items = len(filtered)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    page_items = filtered[(page - 1) * page_size : page * page_size]

    return InspectionDashboardOut(
        summary=summary,
        tasks=page_items,
        pagination=PaginationOut(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
        available_filters={
            "localities": sorted(localities_set),
            "statuses": sorted(statuses_set),
        },
        map_features={"type": "FeatureCollection", "features": map_features},
    )


@router.get("/{inspection_id}")
def get_inspection_or_task(
    inspection_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    """
    Retrieve either a Page 6 InspectionTask workspace or a submitted FieldInspection record.
    """
    if _has_table(db, "inspection_tasks"):
        task = (
            db.query(InspectionTask)
            .options(
                joinedload(InspectionTask.tree),
                joinedload(InspectionTask.report),
                joinedload(InspectionTask.field_inspection).joinedload(FieldInspection.risk_assessment),
            )
            .filter(
                or_(
                    InspectionTask.id == inspection_id,
                    InspectionTask.field_inspection_id == inspection_id,
                )
            )
            .first()
        )
        if task:
            insp_user = db.query(User).filter(User.id == task.inspector_id).first() if task.inspector_id else None
            fi = task.field_inspection
            ra = fi.risk_assessment if fi else None
            return {
                "record_type": "inspection_task",
                "id": str(task.id),
                "task_reference": task.task_reference,
                "status": task.status,
                "inspection_type": task.inspection_type,
                "jurisdiction": task.jurisdiction,
                "instructions": task.instructions,
                "due_at": task.due_at.isoformat() if task.due_at else None,
                "accepted_at": task.accepted_at.isoformat() if task.accepted_at else None,
                "started_at": task.started_at.isoformat() if task.started_at else None,
                "submitted_at": task.submitted_at.isoformat() if task.submitted_at else None,
                "inspector_id": str(task.inspector_id) if task.inspector_id else None,
                "inspector_name": insp_user.full_name if insp_user else None,
                "report_id": str(task.report_id) if task.report_id else None,
                "case_reference": task.report.reference_code if task.report else None,
                "tree_id": str(task.tree_id) if task.tree_id else None,
                "tree": {
                    "id": str(task.tree.id),
                    "external_tree_id": task.tree.external_tree_id,
                    "species_common": task.tree.species_common,
                    "species_scientific": task.tree.species_scientific,
                    "ward_name": task.tree.ward_name,
                    "locality": task.tree.locality,
                    "latitude": task.tree.latitude,
                    "longitude": task.tree.longitude,
                    "height_m": task.tree.height_m,
                    "girth_cm": task.tree.girth_cm,
                    "canopy_diameter_m": task.tree.canopy_diameter_m,
                    "health_status": task.tree.health_status,
                }
                if task.tree
                else None,
                "gps_latitude": task.gps_latitude,
                "gps_longitude": task.gps_longitude,
                "gps_accuracy_m": task.gps_accuracy_m,
                "gps_discrepancy_m": task.gps_discrepancy_m,
                "gps_discrepancy_reason": task.gps_discrepancy_reason,
                "gps_discrepancy_threshold_m": GPS_DISCREPANCY_THRESHOLD_M,
                "draft_data": task.draft_data or {},
                "evidence_items": task.evidence_items or [],
                "field_inspection_id": str(task.field_inspection_id) if task.field_inspection_id else None,
                "risk_assessment": {
                    "id": str(ra.id),
                    "composite_risk_score": ra.composite_risk_score,
                    "risk_tier": ra.risk_tier,
                    "recommended_action": ra.recommended_action,
                    "methodology_version": ra.methodology_version,
                }
                if ra
                else None,
            }

    # Legacy FieldInspection lookup
    i = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.tree), joinedload(FieldInspection.risk_assessment))
        .filter(FieldInspection.id == inspection_id)
        .first()
    )
    if not i:
        raise HTTPException(status_code=404, detail="Inspection not found")
    ra = i.risk_assessment
    return {
        "record_type": "field_inspection",
        "id": str(i.id),
        "field_inspection_id": str(i.id),
        "tree_id": str(i.tree_id),
        "report_id": str(i.report_id) if i.report_id else None,
        "status": "assessment_completed" if ra else "awaiting_risk_assessment",
        "trunk_condition": i.trunk_condition,
        "root_zone_condition": i.root_zone_condition,
        "canopy_dieback_pct": i.canopy_dieback_pct,
        "lean_angle_deg": i.lean_angle_deg,
        "pest_or_disease_signs": i.pest_or_disease_signs,
        "target_occupancy": i.target_occupancy,
        "inspection_notes": i.inspection_notes,
        "inspected_at": i.inspected_at.isoformat(),
        "tree": {
            "id": str(i.tree.id),
            "external_tree_id": i.tree.external_tree_id,
            "species_common": i.tree.species_common,
            "species_scientific": i.tree.species_scientific,
            "ward_name": i.tree.ward_name,
            "latitude": i.tree.latitude,
            "longitude": i.tree.longitude,
            "height_m": i.tree.height_m,
            "girth_cm": i.tree.girth_cm,
        }
        if i.tree
        else None,
        "risk_assessment": {
            "id": str(ra.id),
            "failure_likelihood_score": ra.failure_likelihood_score,
            "impact_severity_score": ra.impact_severity_score,
            "target_rating_score": ra.target_rating_score,
            "composite_risk_score": ra.composite_risk_score,
            "risk_tier": ra.risk_tier,
            "recommended_action": ra.recommended_action,
            "methodology_version": ra.methodology_version,
            "factor_breakdown": ra.factor_breakdown,
        }
        if ra
        else None,
    }


@router.post("/{task_id}/accept")
def accept_inspection_task(
    task_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = db.query(InspectionTask).filter(InspectionTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)
    if task.status in ("submitted", "awaiting_risk_assessment", "assessment_completed"):
        raise HTTPException(status_code=400, detail="Completed inspection cannot be re-accepted")

    task.status = "accepted"
    task.accepted_at = datetime.now(timezone.utc)
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="inspection_accepted",
            entity_type="inspection_task",
            entity_id=str(task.id),
            details={"task_reference": task.task_reference},
        )
    )
    db.commit()
    return {"id": str(task.id), "status": task.status, "accepted_at": task.accepted_at.isoformat()}


@router.post("/{task_id}/start")
def start_inspection_task(
    task_id: UUID,
    payload: InspectionStartPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = (
        db.query(InspectionTask)
        .options(joinedload(InspectionTask.tree))
        .filter(InspectionTask.id == task_id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)
    if task.status in ("submitted", "awaiting_risk_assessment", "assessment_completed"):
        raise HTTPException(status_code=400, detail="Inspection already submitted")

    discrepancy_m = None
    if payload.latitude is not None and payload.longitude is not None:
        task.gps_latitude = payload.latitude
        task.gps_longitude = payload.longitude
        task.gps_accuracy_m = payload.accuracy_m
        if task.tree:
            discrepancy_m = round(
                haversine_meters(task.tree.latitude, task.tree.longitude, payload.latitude, payload.longitude),
                1,
            )
            task.gps_discrepancy_m = discrepancy_m
            if payload.discrepancy_reason:
                task.gps_discrepancy_reason = payload.discrepancy_reason

    task.status = "in_progress"
    task.started_at = task.started_at or datetime.now(timezone.utc)
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="inspection_started",
            entity_type="inspection_task",
            entity_id=str(task.id),
            details={"gps_discrepancy_m": discrepancy_m},
        )
    )
    db.commit()
    return {
        "id": str(task.id),
        "status": task.status,
        "started_at": task.started_at.isoformat(),
        "gps_discrepancy_m": discrepancy_m,
        "discrepancy_warning": bool(discrepancy_m is not None and discrepancy_m > GPS_DISCREPANCY_THRESHOLD_M),
    }


@router.patch("/{task_id}")
@router.post("/{task_id}/observations")
def save_inspection_draft(
    task_id: UUID,
    payload: InspectionDraftPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = (
        db.query(InspectionTask)
        .options(joinedload(InspectionTask.tree))
        .filter(InspectionTask.id == task_id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)
    if task.status in ("submitted", "awaiting_risk_assessment", "assessment_completed"):
        raise HTTPException(status_code=400, detail="Submitted inspection cannot be overwritten as draft")

    if payload.tree_id:
        tree = db.query(Tree).filter(Tree.id == payload.tree_id).first()
        if not tree:
            raise HTTPException(status_code=404, detail="Selected tree not found")
        task.tree_id = tree.id

    if payload.gps_latitude is not None and payload.gps_longitude is not None:
        task.gps_latitude = payload.gps_latitude
        task.gps_longitude = payload.gps_longitude
        task.gps_accuracy_m = payload.gps_accuracy_m
        if task.tree:
            task.gps_discrepancy_m = round(
                haversine_meters(task.tree.latitude, task.tree.longitude, payload.gps_latitude, payload.gps_longitude),
                1,
            )
    if payload.gps_discrepancy_reason is not None:
        task.gps_discrepancy_reason = payload.gps_discrepancy_reason

    merged = dict(task.draft_data or {})
    merged.update(payload.draft_data)
    task.draft_data = merged
    if task.status in ("assigned", "accepted", "scheduled"):
        task.status = "in_progress"
        task.started_at = task.started_at or datetime.now(timezone.utc)

    db.commit()
    return {
        "id": str(task.id),
        "status": task.status,
        "gps_discrepancy_m": task.gps_discrepancy_m,
        "updated_at": task.updated_at.isoformat(),
    }


@router.post("/{task_id}/evidence", status_code=status.HTTP_201_CREATED)
def add_inspection_evidence(
    task_id: UUID,
    payload: InspectionEvidenceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = db.query(InspectionTask).filter(InspectionTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)
    if task.status in ("submitted", "awaiting_risk_assessment", "assessment_completed"):
        raise HTTPException(status_code=400, detail="Cannot modify evidence on a submitted inspection")

    item = {
        "id": secrets.token_hex(6),
        "category": payload.category,
        "url": payload.data_url_or_ref,
        "caption": payload.caption,
        "captured_at": datetime.now(timezone.utc).isoformat(),
        "uploader_id": str(current_user.id),
        "uploader_name": current_user.full_name,
        "verification_status": "staged",
    }
    items = list(task.evidence_items or [])
    items.append(item)
    task.evidence_items = items
    db.commit()
    return item


@router.delete("/{task_id}/evidence/{evidence_id}")
def remove_inspection_evidence(
    task_id: UUID,
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = db.query(InspectionTask).filter(InspectionTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)
    if task.status in ("submitted", "awaiting_risk_assessment", "assessment_completed"):
        raise HTTPException(status_code=400, detail="Cannot remove evidence after submission")

    items = [e for e in (task.evidence_items or []) if e.get("id") != evidence_id]
    task.evidence_items = items
    db.commit()
    return {"removed": evidence_id, "remaining": len(items)}


@router.post("/{task_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_inspection_task(
    task_id: UUID,
    payload: InspectionSubmitPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    if not payload.declaration_confirmed:
        raise HTTPException(status_code=400, detail="Inspector field-observation declaration must be confirmed")

    # Idempotency guard against duplicate offline-sync submissions
    existing_idem = (
        db.query(InspectionTask)
        .filter(InspectionTask.idempotency_key == payload.idempotency_key)
        .first()
    )
    if existing_idem and existing_idem.field_inspection_id:
        return {
            "idempotent_replay": True,
            "task_id": str(existing_idem.id),
            "field_inspection_id": str(existing_idem.field_inspection_id),
            "status": existing_idem.status,
            "handoff_url": f"/app/risk-assessments?inspectionId={existing_idem.field_inspection_id}",
        }

    task = db.query(InspectionTask).filter(InspectionTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Inspection task not found")
    _assert_task_access(task, current_user)

    target_tree_id = payload.tree_id or task.tree_id
    if not target_tree_id:
        raise HTTPException(
            status_code=400,
            detail="A confirmed tree_id is required before submitting the final inspection",
        )
    tree = db.query(Tree).filter(Tree.id == target_tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Linked tree not found")

    if task.gps_discrepancy_m and task.gps_discrepancy_m > GPS_DISCREPANCY_THRESHOLD_M and not (
        task.gps_discrepancy_reason and task.gps_discrepancy_reason.strip()
    ):
        raise HTTPException(
            status_code=400,
            detail=f"GPS coordinates differ by {task.gps_discrepancy_m} m (> {GPS_DISCREPANCY_THRESHOLD_M} m); record a discrepancy explanation before submitting",
        )

    now = datetime.now(timezone.utc)
    task.tree_id = tree.id
    if payload.draft_data:
        merged = dict(task.draft_data or {})
        merged.update(payload.draft_data)
        task.draft_data = merged

    # Mark staged evidence as verified field evidence
    verified_evidence = []
    evidence_urls = []
    for ev in task.evidence_items or []:
        ev_copy = dict(ev)
        ev_copy["verification_status"] = "verified_field"
        verified_evidence.append(ev_copy)
        if ev_copy.get("url"):
            evidence_urls.append(str(ev_copy["url"]))
    task.evidence_items = verified_evidence

    # Create immutable FieldInspection record
    fi = FieldInspection(
        tree_id=tree.id,
        report_id=task.report_id,
        inspector_id=current_user.id,
        inspection_notes=payload.inspection_notes.strip(),
        trunk_condition=payload.trunk_condition,
        root_zone_condition=payload.root_zone_condition,
        canopy_dieback_pct=payload.canopy_dieback_pct,
        lean_angle_deg=payload.lean_angle_deg,
        pest_or_disease_signs=payload.pest_or_disease_signs,
        target_occupancy=payload.target_occupancy,
        inspected_at=now,
    )
    db.add(fi)
    db.flush()

    # Store independent biometric observation (never overwrites original census fields)
    if _has_table(db, "tree_observations") and any(
        [payload.height_m is not None, payload.girth_cm is not None, payload.canopy_diameter_m is not None]
    ):
        db.add(
            TreeObservation(
                tree_id=tree.id,
                observer_user_id=current_user.id,
                observer_role=current_user.role.value,
                source_type=DataProvenanceType.FIELD_OBSERVED,
                observed_at=now,
                height_m=payload.height_m,
                girth_cm=payload.girth_cm,
                canopy_diameter_m=payload.canopy_diameter_m,
                notes=payload.inspection_notes.strip()[:500],
                evidence_urls=evidence_urls or None,
                verification_status="verified",
            )
        )

    task.field_inspection_id = fi.id
    task.submitted_at = now
    task.idempotency_key = payload.idempotency_key
    task.status = "awaiting_risk_assessment"

    # Update linked Page 5 CaseWorkflow & public CitizenReport status
    if task.report_id:
        report = db.query(CitizenReport).filter(CitizenReport.id == task.report_id).first()
        if report:
            report.status = ReportStatus.INSPECTED
            if not report.tree_id:
                report.tree_id = tree.id
            if _has_table(db, "case_workflows"):
                wf = db.query(CaseWorkflow).filter(CaseWorkflow.report_id == report.id).first()
                if wf:
                    wf.internal_status = "awaiting_risk_review"

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="inspection_submitted",
            entity_type="field_inspection",
            entity_id=str(fi.id),
            details={
                "task_id": str(task.id),
                "task_reference": task.task_reference,
                "report_id": str(task.report_id) if task.report_id else None,
                "tree_id": str(tree.id),
            },
        )
    )
    db.commit()

    return {
        "idempotent_replay": False,
        "task_id": str(task.id),
        "field_inspection_id": str(fi.id),
        "status": task.status,
        "handoff_url": f"/app/risk-assessments?inspectionId={fi.id}",
    }


@router.get("/{inspection_id}/risk-readiness", response_model=InspectionRiskReadinessOut)
def get_risk_readiness(
    inspection_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    task = None
    if _has_table(db, "inspection_tasks"):
        task = (
            db.query(InspectionTask)
            .filter(
                or_(
                    InspectionTask.id == inspection_id,
                    InspectionTask.field_inspection_id == inspection_id,
                )
            )
            .first()
        )
    fi = (
        db.query(FieldInspection)
        .filter(
            FieldInspection.id == (task.field_inspection_id if task and task.field_inspection_id else inspection_id)
        )
        .first()
    )

    missing: List[str] = []
    preview: Dict[str, Any] = {}
    if fi:
        preview = {
            "trunk_condition": fi.trunk_condition,
            "root_zone_condition": fi.root_zone_condition,
            "canopy_dieback_pct": fi.canopy_dieback_pct,
            "lean_angle_deg": fi.lean_angle_deg,
            "pest_or_disease_signs": fi.pest_or_disease_signs,
            "target_occupancy": fi.target_occupancy,
        }
    elif task:
        draft = task.draft_data or {}
        if not task.tree_id:
            missing.append("Confirmed tree_id")
        for req_key, label in [
            ("trunk_condition", "Trunk condition"),
            ("root_zone_condition", "Root-zone condition"),
            ("canopy_dieback_pct", "Canopy dieback (%)"),
            ("lean_angle_deg", "Lean angle (°)"),
            ("target_occupancy", "Target occupancy"),
            ("inspection_notes", "Field inspection notes"),
        ]:
            if draft.get(req_key) in (None, ""):
                missing.append(label)
        preview = {k: v for k, v in draft.items() if k in ("trunk_condition", "root_zone_condition", "canopy_dieback_pct", "lean_angle_deg", "target_occupancy")}
    else:
        raise HTTPException(status_code=404, detail="Inspection not found")

    return InspectionRiskReadinessOut(
        inspection_id=inspection_id,
        field_inspection_id=fi.id if fi else None,
        ready_for_assessment=(fi is not None and len(missing) == 0),
        missing_fields=missing,
        handoff_url=f"/app/risk-assessments?inspectionId={fi.id}" if fi else None,
        inputs_preview=preview,
    )


@router.get("/{inspection_id}/history")
def get_inspection_history(
    inspection_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    logs = (
        db.query(AuditLog)
        .filter(
            or_(
                AuditLog.entity_id == str(inspection_id),
                AuditLog.details["task_id"].as_string() == str(inspection_id),
            )
        )
        .order_by(AuditLog.created_at.desc())
        .all()
    )
    return [
        {
            "id": str(l.id),
            "action": l.action,
            "entity_type": l.entity_type,
            "details": l.details,
            "created_at": l.created_at.isoformat(),
        }
        for l in logs
    ]
