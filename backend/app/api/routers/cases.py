import csv
import io
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, inspect, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import (
    AuditLog,
    CaseNote,
    CaseWorkflow,
    CitizenReport,
    FieldInspection,
    InspectionTask,
    ReportStatus,
    RiskAssessment,
    Tree,
    User,
    UserRole,
    WorkOrder,
    WorkOrderStatus,
)
from app.schemas import (
    CaseActivityOut,
    CaseAnalyticsOverviewOut,
    CaseAssignRequest,
    CaseDecisionCreate,
    CaseDetailOut,
    CaseDuplicateAction,
    CaseInfoRequest,
    CaseLinkTreeRequest,
    CaseListItemOut,
    CaseNoteCreate,
    CaseNoteOut,
    CaseQueueFiltersOut,
    CaseQueueResponse,
    CaseStatusUpdate,
    PaginationOut,
)
from app.services.cases import (
    ALLOWED_CASE_TRANSITIONS,
    INBOX_TAB_STATUSES,
    INTERNAL_TO_PUBLIC_STATUS,
    OVERDUE_REVIEW_DAYS,
    compute_operational_priority,
    find_duplicate_candidates,
    find_nearby_trees,
    get_or_synthesize_workflow_state,
)

router = APIRouter(tags=["Officer Case Management"])

PRIORITY_DISCLAIMER = (
    "Operational triage priority governs officer review sequence only. "
    "It does not determine structural tree hazard (see Bengaluru Urban Forest Manual risk assessment)."
)


def _has_table(db: Session, name: str) -> bool:
    return inspect(db.get_bind()).has_table(name)


def _get_or_create_workflow(db: Session, report: CitizenReport) -> CaseWorkflow:
    wf = db.query(CaseWorkflow).filter(CaseWorkflow.report_id == report.id).first()
    if wf:
        return wf
    state = get_or_synthesize_workflow_state(db, report, None)
    wf = CaseWorkflow(
        report_id=report.id,
        internal_status=state["internal_status"],
        operational_priority=state["operational_priority"],
        priority_score=state["priority_score"],
        priority_reasons=state["priority_reasons"],
        assigned_officer_id=state["assigned_officer_id"],
    )
    db.add(wf)
    db.flush()
    return wf


def _next_action_label(internal_status: str) -> str:
    mapping = {
        "submitted": "Initial triage & evidence check",
        "under_review": "Confirm inspection readiness or request info",
        "needs_information": "Await additional citizen/site details",
        "ready_for_inspection": "Assign field inspector",
        "inspection_assigned": "Complete field inspection",
        "inspection_completed": "Run risk assessment review",
        "awaiting_risk_review": "Complete structural risk assessment",
        "assessment_completed": "Record officer decision",
        "awaiting_decision": "Record officer decision",
        "action_approved": "Create or dispatch maintenance work order",
        "maintenance_in_progress": "Track maintenance completion",
        "awaiting_verification": "Verify intervention completion",
        "resolved": "Confirm closure",
        "closed": "Closed",
        "duplicate_confirmed": "Linked duplicate — closed",
        "rejected": "Rejected",
        "cancelled": "Cancelled",
        "reopened": "Re-triage reopened case",
    }
    return mapping.get(internal_status, "Review case")


def _build_case_rows(db: Session, reports: List[CitizenReport]) -> List[CaseListItemOut]:
    if not reports:
        return []

    rep_ids = [r.id for r in reports]
    wf_map: Dict[UUID, CaseWorkflow] = {}
    if _has_table(db, "case_workflows"):
        for wf in db.query(CaseWorkflow).filter(CaseWorkflow.report_id.in_(rep_ids)).all():
            wf_map[wf.report_id] = wf

    task_map: Dict[UUID, InspectionTask] = {}
    if _has_table(db, "inspection_tasks"):
        for t in (
            db.query(InspectionTask)
            .filter(InspectionTask.report_id.in_(rep_ids))
            .order_by(InspectionTask.created_at.desc())
            .all()
        ):
            if t.report_id and t.report_id not in task_map:
                task_map[t.report_id] = t

    user_ids = set()
    for r in reports:
        if r.assigned_coordinator_id:
            user_ids.add(r.assigned_coordinator_id)
    for wf in wf_map.values():
        if wf.assigned_officer_id:
            user_ids.add(wf.assigned_officer_id)
    for t in task_map.values():
        if t.inspector_id:
            user_ids.add(t.inspector_id)

    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=OVERDUE_REVIEW_DAYS)
    terminal = {"resolved", "closed", "duplicate_confirmed", "rejected", "cancelled"}

    items: List[CaseListItemOut] = []
    for r in reports:
        state = get_or_synthesize_workflow_state(db, r, wf_map.get(r.id))
        internal_status = state["internal_status"]
        task = task_map.get(r.id)
        inspector_id = task.inspector_id if task else None
        officer_id = state["assigned_officer_id"]
        created_dt = r.created_at if r.created_at.tzinfo else r.created_at.replace(tzinfo=timezone.utc)
        age_days = max(0, (now - created_dt).days)
        is_overdue = (internal_status not in terminal) and (created_dt < cutoff)

        items.append(
            CaseListItemOut(
                id=r.id,
                reference_code=r.reference_code,
                tree_id=r.tree_id,
                external_tree_id=r.tree.external_tree_id if r.tree else None,
                category=r.category,
                ward_name=r.ward_name or (r.tree.ward_name if r.tree else None),
                latitude=r.latitude,
                longitude=r.longitude,
                public_status=r.status.value,
                internal_status=internal_status,
                operational_priority=state["operational_priority"],
                priority_score=state["priority_score"],
                priority_reasons=state["priority_reasons"],
                has_evidence=bool(r.evidence_urls and len(r.evidence_urls) > 0),
                assigned_inspector_id=inspector_id,
                assigned_inspector_name=users[inspector_id].full_name if inspector_id and inspector_id in users else None,
                assigned_officer_id=officer_id,
                assigned_officer_name=users[officer_id].full_name if officer_id and officer_id in users else None,
                next_action=_next_action_label(internal_status),
                is_overdue=is_overdue,
                age_days=age_days,
                created_at=r.created_at,
                updated_at=r.updated_at,
            )
        )
    return items


@router.get("/cases/analytics/overview", response_model=CaseAnalyticsOverviewOut)
def get_cases_overview(
    locality: Optional[str] = None,
    date_range: str = "all",
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    q = db.query(CitizenReport).options(joinedload(CitizenReport.tree))
    if locality and locality.lower() != "all":
        q = q.filter(func.lower(func.trim(CitizenReport.ward_name)) == locality.strip().lower())
    if date_range in ("7d", "30d", "90d"):
        days = int(date_range[:-1])
        q = q.filter(CitizenReport.created_at >= datetime.now(timezone.utc) - timedelta(days=days))

    rows = _build_case_rows(db, q.all())

    tab_counts = {k: 0 for k in INBOX_TAB_STATUSES}
    tab_counts["all"] = len(rows)
    for item in rows:
        for tab, statuses in INBOX_TAB_STATUSES.items():
            if item.internal_status in statuses:
                tab_counts[tab] += 1

    in_progress_tasks = 0
    if _has_table(db, "inspection_tasks"):
        in_progress_tasks = (
            db.query(func.count(InspectionTask.id))
            .filter(InspectionTask.status.in_(["accepted", "scheduled", "in_progress"]))
            .scalar()
            or 0
        )

    return CaseAnalyticsOverviewOut(
        newly_submitted=tab_counts["new"],
        awaiting_review=tab_counts["new"] + tab_counts["under_review"] + tab_counts["needs_information"],
        awaiting_inspection=tab_counts["awaiting_inspection"],
        inspection_in_progress=in_progress_tasks,
        awaiting_risk_review=tab_counts["awaiting_assessment"],
        action_required=tab_counts["awaiting_decision"] + tab_counts["action_in_progress"],
        overdue_cases=sum(1 for r in rows if r.is_overdue),
        verified_and_closed=tab_counts["resolved"] + tab_counts["closed"],
        overdue_threshold_days=OVERDUE_REVIEW_DAYS,
        tab_counts=tab_counts,
    )


@router.get("/cases/inspectors")
def list_available_inspectors(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    users = (
        db.query(User)
        .filter(
            User.is_active.is_(True),
            User.role.in_([UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN]),
        )
        .order_by(User.full_name.asc())
        .all()
    )
    return [
        {
            "id": str(u.id),
            "full_name": u.full_name,
            "role": u.role.value,
            "ward_scope": u.ward_scope,
        }
        for u in users
    ]


@router.get("/cases", response_model=CaseQueueResponse)
def list_cases_queue(
    tab: str = "all",
    locality: Optional[str] = None,
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    assigned_officer_id: Optional[UUID] = None,
    priority: Optional[str] = None,
    overdue_only: bool = False,
    q: Optional[str] = None,
    sort_by: str = Query("created_at", pattern="^(created_at|updated_at|reference_code|operational_priority|internal_status|ward_name)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    base_q = db.query(CitizenReport).options(joinedload(CitizenReport.tree))
    all_reports = base_q.order_by(CitizenReport.created_at.desc()).all()
    all_rows = _build_case_rows(db, all_reports)

    tab_counts = {k: 0 for k in INBOX_TAB_STATUSES}
    tab_counts["all"] = len(all_rows)
    for row in all_rows:
        for t_key, statuses in INBOX_TAB_STATUSES.items():
            if row.internal_status in statuses:
                tab_counts[t_key] += 1

    # Facets from real records
    localities = sorted({r.ward_name for r in all_rows if r.ward_name})
    categories = sorted({r.category for r in all_rows if r.category})
    statuses = sorted({r.internal_status for r in all_rows})
    officers_map: Dict[str, str] = {}
    for r in all_rows:
        if r.assigned_officer_id and r.assigned_officer_name:
            officers_map[str(r.assigned_officer_id)] = r.assigned_officer_name

    filtered = all_rows
    if tab and tab != "all" and tab in INBOX_TAB_STATUSES:
        allowed = set(INBOX_TAB_STATUSES[tab])
        filtered = [r for r in filtered if r.internal_status in allowed]
    if locality and locality.lower() != "all":
        filtered = [r for r in filtered if (r.ward_name or "").lower() == locality.strip().lower()]
    if category and category.lower() != "all":
        filtered = [r for r in filtered if r.category.lower() == category.strip().lower()]
    if status_filter and status_filter.lower() != "all":
        filtered = [r for r in filtered if r.internal_status == status_filter.strip().lower()]
    if assigned_officer_id:
        filtered = [r for r in filtered if r.assigned_officer_id == assigned_officer_id]
    if priority and priority.lower() != "all":
        filtered = [r for r in filtered if r.operational_priority == priority.strip().lower()]
    if overdue_only:
        filtered = [r for r in filtered if r.is_overdue]
    if q and q.strip():
        term = q.strip().lower()
        filtered = [
            r
            for r in filtered
            if term in r.reference_code.lower()
            or (r.external_tree_id and term in r.external_tree_id.lower())
            or (r.ward_name and term in r.ward_name.lower())
            or term in r.category.lower()
        ]

    prio_rank = {"critical": 4, "high": 3, "normal": 2, "low": 1}
    reverse = sort_dir == "desc"
    if sort_by == "operational_priority":
        filtered.sort(key=lambda x: prio_rank.get(x.operational_priority, 0), reverse=reverse)
    elif sort_by == "reference_code":
        filtered.sort(key=lambda x: x.reference_code, reverse=reverse)
    elif sort_by == "internal_status":
        filtered.sort(key=lambda x: x.internal_status, reverse=reverse)
    elif sort_by == "ward_name":
        filtered.sort(key=lambda x: (x.ward_name or ""), reverse=reverse)
    elif sort_by == "updated_at":
        filtered.sort(key=lambda x: x.updated_at, reverse=reverse)
    else:
        filtered.sort(key=lambda x: x.created_at, reverse=reverse)

    total_items = len(filtered)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    page_items = filtered[(page - 1) * page_size : page * page_size]

    return CaseQueueResponse(
        items=page_items,
        pagination=PaginationOut(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
        available_filters=CaseQueueFiltersOut(
            localities=localities,
            categories=categories,
            statuses=statuses,
            officers=[{"id": k, "name": v} for k, v in sorted(officers_map.items(), key=lambda kv: kv[1])],
            tab_counts=tab_counts,
        ),
    )


@router.get("/cases/export")
def export_cases_csv(
    tab: str = "all",
    locality: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    reports = db.query(CitizenReport).options(joinedload(CitizenReport.tree)).order_by(CitizenReport.created_at.desc()).all()
    rows = _build_case_rows(db, reports)
    if tab != "all" and tab in INBOX_TAB_STATUSES:
        rows = [r for r in rows if r.internal_status in INBOX_TAB_STATUSES[tab]]
    if locality and locality.lower() != "all":
        rows = [r for r in rows if (r.ward_name or "").lower() == locality.lower()]

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "reference_code",
            "external_tree_id",
            "category",
            "ward_name",
            "internal_status",
            "public_status",
            "operational_priority",
            "assigned_inspector",
            "is_overdue",
            "created_at",
        ]
    )
    for r in rows:
        writer.writerow(
            [
                r.reference_code,
                r.external_tree_id or "",
                r.category,
                r.ward_name or "",
                r.internal_status,
                r.public_status,
                r.operational_priority,
                r.assigned_inspector_name or "",
                r.is_overdue,
                r.created_at.isoformat(),
            ]
        )
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="canopyguard-cases-export.csv"'},
    )


@router.get("/reports/{report_id}", response_model=CaseDetailOut)
def get_case_detail(
    report_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    report = (
        db.query(CitizenReport)
        .options(joinedload(CitizenReport.tree))
        .filter(CitizenReport.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    wf = db.query(CaseWorkflow).filter(CaseWorkflow.report_id == report.id).first() if _has_table(db, "case_workflows") else None
    state = get_or_synthesize_workflow_state(db, report, wf)
    internal_status = state["internal_status"]

    officer_name = None
    if state["assigned_officer_id"]:
        u = db.query(User).filter(User.id == state["assigned_officer_id"]).first()
        officer_name = u.full_name if u else None

    notes_out: List[CaseNoteOut] = []
    if _has_table(db, "case_notes"):
        notes = (
            db.query(CaseNote)
            .filter(CaseNote.report_id == report.id)
            .order_by(CaseNote.created_at.desc())
            .all()
        )
        author_ids = {n.author_user_id for n in notes if n.author_user_id}
        authors = {u.id: u for u in db.query(User).filter(User.id.in_(author_ids)).all()} if author_ids else {}
        for n in notes:
            au = authors.get(n.author_user_id) if n.author_user_id else None
            notes_out.append(
                CaseNoteOut(
                    id=n.id,
                    author_name=au.full_name if au else None,
                    author_role=au.role.value if au else None,
                    note_type=n.note_type,
                    content=n.content,
                    is_private=n.is_private,
                    created_at=n.created_at,
                )
            )

    tasks_out = []
    if _has_table(db, "inspection_tasks"):
        tasks = (
            db.query(InspectionTask)
            .filter(InspectionTask.report_id == report.id)
            .order_by(InspectionTask.created_at.desc())
            .all()
        )
        insp_ids = {t.inspector_id for t in tasks if t.inspector_id}
        insps = {u.id: u for u in db.query(User).filter(User.id.in_(insp_ids)).all()} if insp_ids else {}
        for t in tasks:
            iu = insps.get(t.inspector_id) if t.inspector_id else None
            tasks_out.append(
                {
                    "id": str(t.id),
                    "task_reference": t.task_reference,
                    "status": t.status,
                    "inspection_type": t.inspection_type,
                    "inspector_id": str(t.inspector_id) if t.inspector_id else None,
                    "inspector_name": iu.full_name if iu else None,
                    "due_at": t.due_at.isoformat() if t.due_at else None,
                    "jurisdiction": t.jurisdiction,
                    "instructions": t.instructions,
                    "field_inspection_id": str(t.field_inspection_id) if t.field_inspection_id else None,
                    "created_at": t.created_at.isoformat(),
                }
            )

    inspections = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.risk_assessment))
        .filter(FieldInspection.report_id == report.id)
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )
    inspections_out = []
    risks_out = []
    for i in inspections:
        inspections_out.append(
            {
                "id": str(i.id),
                "trunk_condition": i.trunk_condition,
                "root_zone_condition": i.root_zone_condition,
                "canopy_dieback_pct": i.canopy_dieback_pct,
                "lean_angle_deg": i.lean_angle_deg,
                "target_occupancy": i.target_occupancy,
                "inspection_notes": i.inspection_notes,
                "inspected_at": i.inspected_at.isoformat(),
            }
        )
        if i.risk_assessment:
            ra = i.risk_assessment
            risks_out.append(
                {
                    "id": str(ra.id),
                    "inspection_id": str(i.id),
                    "composite_risk_score": ra.composite_risk_score,
                    "risk_tier": ra.risk_tier,
                    "recommended_action": ra.recommended_action,
                    "methodology_version": ra.methodology_version,
                    "created_at": ra.created_at.isoformat(),
                }
            )

    work_orders = (
        db.query(WorkOrder)
        .filter(WorkOrder.report_id == report.id)
        .order_by(WorkOrder.created_at.desc())
        .all()
    )
    wo_out = [
        {
            "id": str(w.id),
            "title": w.title,
            "action_type": w.action_type,
            "status": w.status.value,
            "created_at": w.created_at.isoformat(),
            "verified_at": w.verified_at.isoformat() if w.verified_at else None,
        }
        for w in work_orders
    ]

    now = datetime.now(timezone.utc)
    created_dt = report.created_at if report.created_at.tzinfo else report.created_at.replace(tzinfo=timezone.utc)
    age_days = max(0, (now - created_dt).days)
    terminal = {"resolved", "closed", "duplicate_confirmed", "rejected", "cancelled"}

    return CaseDetailOut(
        id=report.id,
        reference_code=report.reference_code,
        tree_id=report.tree_id,
        external_tree_id=report.tree.external_tree_id if report.tree else None,
        tree_species_common=report.tree.species_common if report.tree else None,
        tree_species_scientific=report.tree.species_scientific if report.tree else None,
        tree_ward=report.tree.ward_name if report.tree else None,
        category=report.category,
        description=report.description,
        latitude=report.latitude,
        longitude=report.longitude,
        ward_name=report.ward_name,
        evidence_urls=list(report.evidence_urls or []),
        public_status=report.status.value,
        internal_status=internal_status,
        allowed_next_statuses=sorted(ALLOWED_CASE_TRANSITIONS.get(internal_status, set())),
        operational_priority=state["operational_priority"],
        priority_score=state["priority_score"],
        priority_reasons=state["priority_reasons"],
        priority_disclaimer=PRIORITY_DISCLAIMER,
        assigned_officer_name=officer_name,
        duplicate_of_report_id=state["duplicate_of_report_id"],
        related_report_ids=[str(x) for x in state["related_report_ids"]],
        info_request_message=state["info_request_message"],
        decision_outcome=state["decision_outcome"],
        approved_intervention=state["approved_intervention"],
        decision_reasoning=state["decision_reasoning"],
        responsible_team=state["responsible_team"],
        decision_at=state["decision_at"],
        age_days=age_days,
        is_overdue=(internal_status not in terminal) and (age_days >= OVERDUE_REVIEW_DAYS),
        created_at=report.created_at,
        updated_at=report.updated_at,
        notes=notes_out,
        duplicate_candidates=find_duplicate_candidates(db, report),
        nearby_trees=[] if report.tree_id else find_nearby_trees(db, report.latitude, report.longitude),
        inspection_tasks=tasks_out,
        inspections=inspections_out,
        risk_assessments=risks_out,
        work_orders=wo_out,
    )


@router.patch("/reports/{report_id}/status")
def update_case_status(
    report_id: UUID,
    payload: CaseStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    target = payload.internal_status.strip().lower()
    if target not in INTERNAL_TO_PUBLIC_STATUS:
        raise HTTPException(status_code=400, detail=f"Unknown workflow status '{target}'")

    wf = _get_or_create_workflow(db, report)
    allowed = ALLOWED_CASE_TRANSITIONS.get(wf.internal_status, set())
    if target != wf.internal_status and target not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Illegal status transition from '{wf.internal_status}' to '{target}'",
        )

    if target in ("rejected", "cancelled") and not (payload.reason and payload.reason.strip()):
        raise HTTPException(
            status_code=400,
            detail="A written reason is required to reject or cancel a report",
        )

    prev = wf.internal_status
    wf.internal_status = target
    wf.assigned_officer_id = wf.assigned_officer_id or current_user.id
    report.status = INTERNAL_TO_PUBLIC_STATUS[target]
    report.assigned_coordinator_id = report.assigned_coordinator_id or current_user.id

    if payload.reason and _has_table(db, "case_notes"):
        db.add(
            CaseNote(
                report_id=report.id,
                author_user_id=current_user.id,
                note_type="status_change",
                content=f"Status {prev} -> {target}: {payload.reason.strip()}",
                is_private=True,
            )
        )

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="case_status_changed",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"from": prev, "to": target, "public_status": report.status.value, "reason": payload.reason},
        )
    )
    db.commit()
    return {"id": str(report.id), "internal_status": wf.internal_status, "public_status": report.status.value}


@router.post("/reports/{report_id}/notes", response_model=CaseNoteOut, status_code=status.HTTP_201_CREATED)
def add_case_note(
    report_id: UUID,
    payload: CaseNoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    note = CaseNote(
        report_id=report.id,
        author_user_id=current_user.id,
        note_type="internal_note",
        content=payload.content.strip(),
        is_private=True,
    )
    db.add(note)
    db.flush()
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="case_note_added",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"note_id": str(note.id)},
        )
    )
    db.commit()
    db.refresh(note)
    return CaseNoteOut(
        id=note.id,
        author_name=current_user.full_name,
        author_role=current_user.role.value,
        note_type=note.note_type,
        content=note.content,
        is_private=note.is_private,
        created_at=note.created_at,
    )


@router.post("/reports/{report_id}/request-information")
def request_additional_information(
    report_id: UUID,
    payload: CaseInfoRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    wf = _get_or_create_workflow(db, report)
    wf.internal_status = "needs_information"
    wf.info_request_message = payload.message.strip()
    report.status = INTERNAL_TO_PUBLIC_STATUS["needs_information"]

    db.add(
        CaseNote(
            report_id=report.id,
            author_user_id=current_user.id,
            note_type="info_request",
            content=payload.message.strip(),
            is_private=True,
        )
    )
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="case_information_requested",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"message": payload.message.strip()},
        )
    )
    db.commit()
    return {"id": str(report.id), "internal_status": wf.internal_status}


@router.post("/reports/{report_id}/link-tree")
def link_tree_to_case(
    report_id: UUID,
    payload: CaseLinkTreeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")
    tree = db.query(Tree).filter(Tree.id == payload.tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Target tree not found")

    report.tree_id = tree.id
    if _has_table(db, "inspection_tasks"):
        db.query(InspectionTask).filter(
            InspectionTask.report_id == report.id,
            InspectionTask.tree_id.is_(None),
        ).update({"tree_id": tree.id})

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="case_tree_linked",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"tree_id": str(tree.id), "external_tree_id": tree.external_tree_id},
        )
    )
    db.commit()
    return {"id": str(report.id), "tree_id": str(tree.id), "external_tree_id": tree.external_tree_id}


@router.post("/reports/{report_id}/duplicate")
def handle_duplicate_review(
    report_id: UUID,
    payload: CaseDuplicateAction,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    if report_id == payload.target_report_id:
        raise HTTPException(status_code=400, detail="Cannot mark a report as duplicate of itself")

    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    target = db.query(CitizenReport).filter(CitizenReport.id == payload.target_report_id).first()
    if not report or not target:
        raise HTTPException(status_code=404, detail="Report not found")

    wf = _get_or_create_workflow(db, report)
    related = list(wf.related_report_ids or [])
    if str(target.id) not in related:
        related.append(str(target.id))
    wf.related_report_ids = related

    if payload.action == "confirm_duplicate":
        wf.duplicate_of_report_id = target.id
        wf.internal_status = "duplicate_confirmed"
        report.status = INTERNAL_TO_PUBLIC_STATUS["duplicate_confirmed"]

    db.add(
        CaseNote(
            report_id=report.id,
            author_user_id=current_user.id,
            note_type="internal_note",
            content=f"Duplicate review ({payload.action}) linked to {target.reference_code}. {payload.reason or ''}".strip(),
            is_private=True,
        )
    )
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action=f"case_{payload.action}",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"target_report_id": str(target.id), "target_reference": target.reference_code},
        )
    )
    db.commit()
    return {
        "id": str(report.id),
        "internal_status": wf.internal_status,
        "duplicate_of_report_id": str(wf.duplicate_of_report_id) if wf.duplicate_of_report_id else None,
        "related_report_ids": wf.related_report_ids,
    }


@router.post("/reports/{report_id}/assign", status_code=status.HTTP_201_CREATED)
def assign_inspection(
    report_id: UUID,
    payload: CaseAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    inspector = db.query(User).filter(User.id == payload.inspector_id, User.is_active.is_(True)).first()
    if not inspector or inspector.role not in (UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN):
        raise HTTPException(status_code=400, detail="Assigned user must be an active Inspector, Coordinator, or Admin")

    wf = _get_or_create_workflow(db, report)
    wf.internal_status = "inspection_assigned"
    wf.assigned_officer_id = current_user.id
    report.status = ReportStatus.INSPECTION_SCHEDULED
    report.assigned_coordinator_id = current_user.id

    task_ref = f"INSP-{secrets.token_hex(3).upper()}"
    task = InspectionTask(
        task_reference=task_ref,
        report_id=report.id,
        tree_id=report.tree_id,
        assigned_by_id=current_user.id,
        inspector_id=inspector.id,
        inspection_type=payload.inspection_type,
        jurisdiction=payload.jurisdiction or report.ward_name,
        instructions=payload.instructions,
        due_at=payload.due_at,
        status="assigned",
    )
    db.add(task)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="inspection_assigned",
            entity_type="inspection_task",
            entity_id=str(task.id),
            details={
                "task_reference": task_ref,
                "report_id": str(report.id),
                "inspector_id": str(inspector.id),
                "tree_id": str(report.tree_id) if report.tree_id else None,
            },
        )
    )
    db.commit()
    return {
        "inspection_task_id": str(task.id),
        "task_reference": task_ref,
        "report_id": str(report.id),
        "tree_id": str(report.tree_id) if report.tree_id else None,
        "inspector_id": str(inspector.id),
        "status": task.status,
    }


@router.post("/reports/{report_id}/decision")
def record_officer_decision(
    report_id: UUID,
    payload: CaseDecisionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Case report not found")

    wf = _get_or_create_workflow(db, report)
    wf.decision_outcome = payload.decision_outcome
    wf.approved_intervention = payload.approved_intervention
    wf.decision_reasoning = payload.reasoning.strip()
    wf.responsible_team = payload.responsible_team
    wf.decision_by_id = current_user.id
    wf.decision_at = datetime.now(timezone.utc)

    created_wo_id = None
    if payload.decision_outcome == "approve_intervention":
        wf.internal_status = "action_approved"
        report.status = ReportStatus.WORK_ORDER_CREATED
        if payload.create_work_order:
            if not report.tree_id:
                raise HTTPException(
                    status_code=400,
                    detail="Link a confirmed tree record before creating a maintenance work order",
                )
            latest_risk = (
                db.query(RiskAssessment)
                .join(FieldInspection, RiskAssessment.inspection_id == FieldInspection.id)
                .filter(FieldInspection.report_id == report.id)
                .order_by(RiskAssessment.created_at.desc())
                .first()
            )
            wo = WorkOrder(
                tree_id=report.tree_id,
                report_id=report.id,
                risk_assessment_id=latest_risk.id if latest_risk else None,
                title=payload.work_order_title or f"Intervention: {payload.approved_intervention or report.category}",
                action_type=payload.approved_intervention or "arborist_intervention",
                instructions=payload.work_order_instructions or payload.reasoning.strip(),
                status=WorkOrderStatus.OPEN,
            )
            db.add(wo)
            db.flush()
            created_wo_id = str(wo.id)
    elif payload.decision_outcome == "further_review":
        wf.internal_status = "under_review"
        report.status = ReportStatus.TRIAGED
    elif payload.decision_outcome == "no_action_required":
        wf.internal_status = "closed"
        report.status = ReportStatus.CLOSED
    elif payload.decision_outcome == "reject":
        wf.internal_status = "rejected"
        report.status = ReportStatus.CLOSED
    else:
        wf.internal_status = "resolved"
        report.status = ReportStatus.VERIFIED

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="officer_decision_recorded",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"decision": payload.decision_outcome, "work_order_id": created_wo_id},
        )
    )
    db.commit()
    return {
        "id": str(report.id),
        "internal_status": wf.internal_status,
        "public_status": report.status.value,
        "work_order_id": created_wo_id,
    }


@router.get("/reports/{report_id}/activity", response_model=List[CaseActivityOut])
def get_case_activity(
    report_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    if not db.query(CitizenReport.id).filter(CitizenReport.id == report_id).first():
        raise HTTPException(status_code=404, detail="Case report not found")

    logs = (
        db.query(AuditLog)
        .filter(
            or_(
                AuditLog.entity_id == str(report_id),
                AuditLog.details["report_id"].as_string() == str(report_id),
            )
        )
        .order_by(AuditLog.created_at.desc())
        .limit(50)
        .all()
    )
    actor_ids = {l.actor_user_id for l in logs if l.actor_user_id}
    actors = {u.id: u for u in db.query(User).filter(User.id.in_(actor_ids)).all()} if actor_ids else {}

    return [
        CaseActivityOut(
            id=str(l.id),
            action=l.action,
            actor_name=actors[l.actor_user_id].full_name if l.actor_user_id and l.actor_user_id in actors else None,
            actor_role=actors[l.actor_user_id].role.value if l.actor_user_id and l.actor_user_id in actors else None,
            details=dict(l.details or {}),
            created_at=l.created_at,
        )
        for l in logs
    ]


@router.get("/reports/{report_id}/inspections")
def get_case_inspections(
    report_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    rows = (
        db.query(FieldInspection)
        .filter(FieldInspection.report_id == report_id)
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )
    return [
        {
            "id": str(i.id),
            "tree_id": str(i.tree_id),
            "trunk_condition": i.trunk_condition,
            "root_zone_condition": i.root_zone_condition,
            "canopy_dieback_pct": i.canopy_dieback_pct,
            "lean_angle_deg": i.lean_angle_deg,
            "target_occupancy": i.target_occupancy,
            "inspection_notes": i.inspection_notes,
            "inspected_at": i.inspected_at.isoformat(),
        }
        for i in rows
    ]


@router.get("/reports/{report_id}/risk-assessments")
def get_case_risk_assessments(
    report_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)),
):
    rows = (
        db.query(RiskAssessment, FieldInspection)
        .join(FieldInspection, RiskAssessment.inspection_id == FieldInspection.id)
        .filter(FieldInspection.report_id == report_id)
        .order_by(RiskAssessment.created_at.desc())
        .all()
    )
    return [
        {
            "id": str(ra.id),
            "inspection_id": str(insp.id),
            "composite_risk_score": ra.composite_risk_score,
            "risk_tier": ra.risk_tier,
            "recommended_action": ra.recommended_action,
            "methodology_version": ra.methodology_version,
            "created_at": ra.created_at.isoformat(),
        }
        for ra, insp in rows
    ]
