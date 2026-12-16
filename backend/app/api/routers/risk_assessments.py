import secrets
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import inspect, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import (
    AuditLog,
    CaseWorkflow,
    CitizenReport,
    FieldInspection,
    InspectionTask,
    RiskAssessment,
    RiskAssessmentRecord,
    Tree,
    User,
    UserRole,
)
from app.schemas import (
    PaginationOut,
    RiskAssessmentCalculatePayload,
    RiskAssessmentCreatePayload,
    RiskAssessmentDashboardOut,
    RiskAssessmentQueueItemOut,
    RiskAssessmentReviewPayload,
    RiskReinspectionRequestPayload,
)
from app.services.risk import (
    METHODOLOGY_V1,
    calculate_structural_risk_assessment,
)

router = APIRouter(prefix="/risk-assessments", tags=["Structural Risk Assessments"])

SAFETY_DISCLAIMER = (
    "CanopyGuard supports structured inspection and documented risk assessment. "
    "Calculated scores depend on the accuracy of field observations and professional judgement. "
    "This software does not independently certify structural safety or authorise tree removal."
)


def _has_table(db: Session, name: str) -> bool:
    return inspect(db.get_bind()).has_table(name)


def _resolve_target(
    db: Session, identifier: UUID
) -> Tuple[Optional[RiskAssessmentRecord], Optional[RiskAssessment], FieldInspection]:
    """
    Resolves either a RiskAssessmentRecord.id, a RiskAssessment.id, or a FieldInspection.id.
    Ensures every assessment context stays anchored to its genuine FieldInspection.
    """
    rec: Optional[RiskAssessmentRecord] = None
    ra: Optional[RiskAssessment] = None
    fi: Optional[FieldInspection] = None

    if _has_table(db, "risk_assessment_records"):
        rec = db.query(RiskAssessmentRecord).filter(RiskAssessmentRecord.id == identifier).first()
        if rec:
            fi = (
                db.query(FieldInspection)
                .options(joinedload(FieldInspection.tree))
                .filter(FieldInspection.id == rec.inspection_id)
                .first()
            )
            if rec.risk_assessment_id:
                ra = db.query(RiskAssessment).filter(RiskAssessment.id == rec.risk_assessment_id).first()

    if not fi:
        ra = db.query(RiskAssessment).filter(RiskAssessment.id == identifier).first()
        if ra:
            fi = (
                db.query(FieldInspection)
                .options(joinedload(FieldInspection.tree))
                .filter(FieldInspection.id == ra.inspection_id)
                .first()
            )

    if not fi:
        fi = (
            db.query(FieldInspection)
            .options(joinedload(FieldInspection.tree), joinedload(FieldInspection.risk_assessment))
            .filter(FieldInspection.id == identifier)
            .first()
        )
        if fi and not ra:
            ra = fi.risk_assessment

    if not fi:
        raise HTTPException(status_code=404, detail="Risk assessment or field inspection not found")

    if not rec and _has_table(db, "risk_assessment_records"):
        rec = (
            db.query(RiskAssessmentRecord)
            .filter(
                RiskAssessmentRecord.inspection_id == fi.id,
                RiskAssessmentRecord.is_active.is_(True),
            )
            .order_by(RiskAssessmentRecord.created_at.desc())
            .first()
        )

    return rec, ra, fi


@router.get("", response_model=RiskAssessmentDashboardOut)
def list_risk_assessments(
    locality: Optional[str] = None,
    tier: Optional[str] = None,
    review_status: Optional[str] = None,
    pending_only: bool = False,
    tree_id: Optional[UUID] = None,
    inspection_id: Optional[UUID] = None,
    report_id: Optional[UUID] = None,
    q: Optional[str] = None,
    sort_by: str = Query("submitted_at", pattern="^(submitted_at|composite_risk_score|risk_tier|assessment_reference)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    inspections = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.tree), joinedload(FieldInspection.risk_assessment))
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )

    records_by_insp: Dict[UUID, RiskAssessmentRecord] = {}
    if _has_table(db, "risk_assessment_records"):
        active_recs = (
            db.query(RiskAssessmentRecord)
            .filter(RiskAssessmentRecord.is_active.is_(True))
            .order_by(RiskAssessmentRecord.created_at.desc())
            .all()
        )
        for r in active_recs:
            records_by_insp.setdefault(r.inspection_id, r)

    report_ids = {fi.report_id for fi in inspections if fi.report_id}
    reports = (
        {r.id: r for r in db.query(CitizenReport).filter(CitizenReport.id.in_(report_ids)).all()}
        if report_ids
        else {}
    )

    user_ids = {fi.inspector_id for fi in inspections}
    for rec in records_by_insp.values():
        user_ids.add(rec.assessor_id)
    for fi in inspections:
        if fi.risk_assessment:
            user_ids.add(fi.risk_assessment.assessor_id)
    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}

    all_items: List[RiskAssessmentQueueItemOut] = []
    localities_set = set()
    tiers_set = set()

    for fi in inspections:
        rec = records_by_insp.get(fi.id)
        ra = fi.risk_assessment
        tree = fi.tree
        rep = reports.get(fi.report_id) if fi.report_id else None
        loc = (tree.ward_name or tree.locality) if tree else (rep.ward_name if rep else None)
        if loc:
            localities_set.add(loc)

        if rec:
            item_id = str(rec.id)
            ref = rec.assessment_reference
            a_status = rec.assessment_status
            r_status = rec.review_status
            meth = rec.methodology_version
            score = rec.composite_risk_score
            r_tier = rec.risk_tier
            assessor_name = users.get(rec.assessor_id).full_name if rec.assessor_id in users else None
            submitted_at = rec.created_at
        elif ra:
            item_id = str(ra.id)
            ref = f"RA-{str(ra.id)[:8].upper()}"
            a_status = "calculated"
            r_status = "pending_review"
            meth = ra.methodology_version
            score = ra.composite_risk_score
            r_tier = ra.risk_tier
            assessor_name = users.get(ra.assessor_id).full_name if ra.assessor_id in users else None
            submitted_at = ra.created_at
        else:
            item_id = str(fi.id)
            ref = f"PEND-{str(fi.id)[:8].upper()}"
            a_status = "pending_assessment"
            r_status = "not_started"
            meth = METHODOLOGY_V1
            score = None
            r_tier = "not_assessed"
            assessor_name = None
            submitted_at = fi.inspected_at

        tiers_set.add(r_tier)
        all_items.append(
            RiskAssessmentQueueItemOut(
                id=item_id,
                assessment_reference=ref,
                inspection_id=fi.id,
                tree_id=fi.tree_id,
                external_tree_id=tree.external_tree_id if tree else None,
                species_common=tree.species_common if tree else None,
                report_id=fi.report_id,
                case_reference=rep.reference_code if rep else None,
                locality=loc,
                inspector_name=users.get(fi.inspector_id).full_name if fi.inspector_id in users else None,
                assessor_name=assessor_name,
                assessment_status=a_status,
                review_status=r_status,
                methodology_version=meth,
                composite_risk_score=score,
                risk_tier=r_tier,
                submitted_at=submitted_at,
            )
        )

    # Calculate honest KPI totals (never count unassessed trees as low risk)
    kpis = {
        "pending_assessments": sum(1 for x in all_items if x.assessment_status == "pending_assessment"),
        "in_progress": sum(1 for x in all_items if x.assessment_status == "draft"),
        "awaiting_review": sum(
            1
            for x in all_items
            if x.assessment_status in ("calculated", "submitted") and x.review_status in ("pending_review", "clarification_requested")
        ),
        "completed": sum(1 for x in all_items if x.review_status == "approved" or x.assessment_status == "reviewed"),
        "very_high_or_critical": sum(1 for x in all_items if x.risk_tier in ("very_high", "critical")),
        "high_classification": sum(1 for x in all_items if x.risk_tier == "high"),
        "medium_or_moderate": sum(1 for x in all_items if x.risk_tier in ("medium", "moderate")),
        "reassessment_required": sum(
            1
            for x in all_items
            if x.review_status in ("return_for_inspection", "returned_for_inspection")
            or x.risk_tier == "manual_classification_review"
        ),
    }

    # Filter queue
    filtered = all_items
    if locality:
        loc_l = locality.strip().lower()
        filtered = [x for x in filtered if x.locality and loc_l in x.locality.lower()]
    if tier:
        t_l = tier.strip().lower()
        if t_l == "high_priority":
            filtered = [x for x in filtered if x.risk_tier in ("high", "very_high", "critical")]
        else:
            filtered = [x for x in filtered if x.risk_tier.lower() == t_l]
    if review_status:
        rs_l = review_status.strip().lower()
        filtered = [x for x in filtered if x.review_status.lower() == rs_l or x.assessment_status.lower() == rs_l]
    if pending_only:
        filtered = [x for x in filtered if x.assessment_status in ("pending_assessment", "draft")]
    if tree_id:
        filtered = [x for x in filtered if x.tree_id == tree_id]
    if inspection_id:
        filtered = [x for x in filtered if x.inspection_id == inspection_id]
    if report_id:
        filtered = [x for x in filtered if x.report_id == report_id]
    if q:
        q_l = q.strip().lower()
        filtered = [
            x
            for x in filtered
            if (x.assessment_reference and q_l in x.assessment_reference.lower())
            or (x.external_tree_id and q_l in x.external_tree_id.lower())
            or (x.case_reference and q_l in x.case_reference.lower())
            or (x.locality and q_l in x.locality.lower())
        ]

    reverse = sort_dir == "desc"
    if sort_by == "composite_risk_score":
        filtered.sort(key=lambda x: (x.composite_risk_score is not None, x.composite_risk_score or -1), reverse=reverse)
    elif sort_by == "risk_tier":
        filtered.sort(key=lambda x: x.risk_tier, reverse=reverse)
    elif sort_by == "assessment_reference":
        filtered.sort(key=lambda x: x.assessment_reference, reverse=reverse)
    else:
        filtered.sort(key=lambda x: x.submitted_at, reverse=reverse)

    total_items = len(filtered)
    total_pages = max(1, (total_items + page_size - 1) // page_size) if total_items else 0
    offset = (page - 1) * page_size
    page_items = filtered[offset : offset + page_size]

    return RiskAssessmentDashboardOut(
        kpis=kpis,
        items=page_items,
        pagination=PaginationOut(
            page=page, page_size=page_size, total_items=total_items, total_pages=total_pages
        ),
        available_filters={
            "localities": sorted(localities_set),
            "tiers": sorted(tiers_set),
        },
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def create_risk_assessment(
    payload: RiskAssessmentCreatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    fi = db.query(FieldInspection).filter(FieldInspection.id == payload.inspection_id).first()
    if not fi:
        raise HTTPException(status_code=404, detail="Referenced field inspection does not exist")

    if not _has_table(db, "risk_assessment_records"):
        raise HTTPException(
            status_code=503,
            detail="risk_assessment_records table not initialized; run migrations",
        )

    existing = (
        db.query(RiskAssessmentRecord)
        .filter(
            RiskAssessmentRecord.inspection_id == fi.id,
            RiskAssessmentRecord.assessment_status == "draft",
            RiskAssessmentRecord.is_active.is_(True),
        )
        .first()
    )
    if existing:
        return {"id": str(existing.id), "assessment_reference": existing.assessment_reference, "status": "draft"}

    ref = f"RA-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(2).upper()}"
    rec = RiskAssessmentRecord(
        assessment_reference=ref,
        inspection_id=fi.id,
        tree_id=fi.tree_id,
        report_id=fi.report_id,
        assessor_id=current_user.id,
        assessment_status="draft",
        review_status="pending_review",
        methodology_version=payload.methodology_version,
        input_snapshot={
            "trunk_condition": fi.trunk_condition,
            "root_zone_condition": fi.root_zone_condition,
            "canopy_dieback_pct": fi.canopy_dieback_pct,
            "lean_angle_deg": fi.lean_angle_deg,
            "pest_or_disease_signs": fi.pest_or_disease_signs,
            "target_occupancy": fi.target_occupancy,
        },
        calculation_result={},
        composite_risk_score=None,
        risk_tier="not_assessed",
        recommended_action="Awaiting documented structural calculation",
        explanation_text="Draft assessment created from submitted field inspection.",
        is_active=True,
    )
    db.add(rec)
    db.commit()
    return {"id": str(rec.id), "assessment_reference": rec.assessment_reference, "status": rec.assessment_status}


@router.get("/{assessment_id}")
def get_risk_assessment_detail(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    rec, ra, fi = _resolve_target(db, assessment_id)
    tree = fi.tree
    rep = db.query(CitizenReport).filter(CitizenReport.id == fi.report_id).first() if fi.report_id else None

    task = None
    if _has_table(db, "inspection_tasks"):
        task = db.query(InspectionTask).filter(InspectionTask.field_inspection_id == fi.id).first()

    user_ids = {fi.inspector_id}
    if rec:
        user_ids.add(rec.assessor_id)
        if rec.reviewer_id:
            user_ids.add(rec.reviewer_id)
    elif ra:
        user_ids.add(ra.assessor_id)
    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}

    history_rows: List[Dict[str, Any]] = []
    if _has_table(db, "risk_assessment_records"):
        rows = (
            db.query(RiskAssessmentRecord)
            .filter(RiskAssessmentRecord.tree_id == fi.tree_id)
            .order_by(RiskAssessmentRecord.created_at.desc())
            .all()
        )
        for h in rows:
            history_rows.append(
                {
                    "id": str(h.id),
                    "assessment_reference": h.assessment_reference,
                    "inspection_id": str(h.inspection_id),
                    "methodology_version": h.methodology_version,
                    "assessment_status": h.assessment_status,
                    "review_status": h.review_status,
                    "composite_risk_score": h.composite_risk_score,
                    "risk_tier": h.risk_tier,
                    "input_snapshot": h.input_snapshot,
                    "is_active": h.is_active,
                    "created_at": h.created_at.isoformat(),
                }
            )

    logs = (
        db.query(AuditLog)
        .filter(
            or_(
                AuditLog.entity_id == str(assessment_id),
                AuditLog.entity_id == str(fi.id),
                AuditLog.entity_id == (str(rec.id) if rec else ""),
            )
        )
        .order_by(AuditLog.created_at.desc())
        .limit(20)
        .all()
    )

    active_assessment: Optional[Dict[str, Any]] = None
    if rec:
        active_assessment = {
            "id": str(rec.id),
            "assessment_reference": rec.assessment_reference,
            "risk_assessment_id": str(rec.risk_assessment_id) if rec.risk_assessment_id else None,
            "assessment_status": rec.assessment_status,
            "review_status": rec.review_status,
            "assessor_name": users.get(rec.assessor_id).full_name if rec.assessor_id in users else None,
            "reviewer_name": users.get(rec.reviewer_id).full_name if rec.reviewer_id and rec.reviewer_id in users else None,
            "review_notes": rec.review_notes,
            "reviewed_at": rec.reviewed_at.isoformat() if rec.reviewed_at else None,
            "methodology_version": rec.methodology_version,
            "composite_risk_score": rec.composite_risk_score,
            "risk_tier": rec.risk_tier,
            "recommended_action": rec.recommended_action,
            "explanation_text": rec.explanation_text,
            "input_snapshot": rec.input_snapshot,
            "calculation_result": rec.calculation_result,
            "created_at": rec.created_at.isoformat(),
        }
    elif ra:
        active_assessment = {
            "id": str(ra.id),
            "assessment_reference": f"RA-{str(ra.id)[:8].upper()}",
            "risk_assessment_id": str(ra.id),
            "assessment_status": "calculated",
            "review_status": "pending_review",
            "assessor_name": users.get(ra.assessor_id).full_name if ra.assessor_id in users else None,
            "reviewer_name": None,
            "review_notes": None,
            "reviewed_at": None,
            "methodology_version": ra.methodology_version,
            "composite_risk_score": ra.composite_risk_score,
            "risk_tier": ra.risk_tier,
            "recommended_action": ra.recommended_action,
            "explanation_text": (
                f"Composite risk score {ra.composite_risk_score} computed under {ra.methodology_version}."
            ),
            "input_snapshot": {
                "trunk_condition": fi.trunk_condition,
                "root_zone_condition": fi.root_zone_condition,
                "canopy_dieback_pct": fi.canopy_dieback_pct,
                "lean_angle_deg": fi.lean_angle_deg,
                "pest_or_disease_signs": fi.pest_or_disease_signs,
                "target_occupancy": fi.target_occupancy,
            },
            "calculation_result": {
                "failure_likelihood_score": ra.failure_likelihood_score,
                "impact_severity_score": ra.impact_severity_score,
                "target_rating_score": ra.target_rating_score,
                "composite_risk_score": ra.composite_risk_score,
                "components": ra.factor_breakdown,
            },
            "created_at": ra.created_at.isoformat(),
        }

    return {
        "assessment": active_assessment,
        "inspection": {
            "id": str(fi.id),
            "task_id": str(task.id) if task else None,
            "task_reference": task.task_reference if task else None,
            "report_id": str(fi.report_id) if fi.report_id else None,
            "case_reference": rep.reference_code if rep else None,
            "inspector_name": users.get(fi.inspector_id).full_name if fi.inspector_id in users else None,
            "inspected_at": fi.inspected_at.isoformat(),
            "trunk_condition": fi.trunk_condition,
            "root_zone_condition": fi.root_zone_condition,
            "canopy_dieback_pct": fi.canopy_dieback_pct,
            "lean_angle_deg": fi.lean_angle_deg,
            "pest_or_disease_signs": fi.pest_or_disease_signs,
            "target_occupancy": fi.target_occupancy,
            "inspection_notes": fi.inspection_notes,
            "evidence_items": task.evidence_items if task else [],
        },
        "tree": {
            "id": str(tree.id),
            "external_tree_id": tree.external_tree_id,
            "species_common": tree.species_common,
            "species_scientific": tree.species_scientific,
            "ward_name": tree.ward_name,
            "locality": tree.locality,
            "latitude": tree.latitude,
            "longitude": tree.longitude,
            "height_m": tree.height_m,
            "girth_cm": tree.girth_cm,
            "health_status": tree.health_status,
        }
        if tree
        else None,
        "history": history_rows,
        "audit_logs": [
            {
                "id": str(l.id),
                "action": l.action,
                "entity_type": l.entity_type,
                "details": l.details,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
        "safety_disclaimer": SAFETY_DISCLAIMER,
    }


@router.post("/{assessment_id}/calculate", status_code=status.HTTP_200_OK)
def calculate_and_store_assessment(
    assessment_id: UUID,
    payload: RiskAssessmentCalculatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    prev_rec, existing_ra, fi = _resolve_target(db, assessment_id)

    # Default inputs strictly from verified FieldInspection record unless authorized assessor adjusts
    trunk = payload.trunk_condition or fi.trunk_condition
    root = payload.root_zone_condition or fi.root_zone_condition
    dieback = payload.canopy_dieback_pct if payload.canopy_dieback_pct is not None else fi.canopy_dieback_pct
    lean = payload.lean_angle_deg if payload.lean_angle_deg is not None else fi.lean_angle_deg
    pest = (
        payload.pest_or_disease_signs
        if payload.pest_or_disease_signs is not None
        else fi.pest_or_disease_signs
    )
    target = payload.target_occupancy or fi.target_occupancy

    try:
        calc = calculate_structural_risk_assessment(
            trunk_condition=trunk,
            root_zone_condition=root,
            canopy_dieback_pct=dieback,
            lean_angle_deg=lean,
            pest_or_disease_signs=pest,
            target_occupancy=target,
            methodology_version=payload.methodology_version,
            height_factor=payload.height_factor,
            parts_likely_to_fail_rating=payload.parts_likely_to_fail_rating,
            probability_of_failure_rating=payload.probability_of_failure_rating,
            target_hazard_factor=payload.target_hazard_factor,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # Upsert summary row on RiskAssessment so Pages 1-5 remain consistent
    if existing_ra:
        existing_ra.assessor_id = current_user.id
        existing_ra.failure_likelihood_score = calc["failure_likelihood_score"]
        existing_ra.impact_severity_score = calc["impact_severity_score"]
        existing_ra.target_rating_score = calc["target_rating_score"]
        existing_ra.composite_risk_score = calc["composite_risk_score"]
        existing_ra.risk_tier = calc["risk_tier"]
        existing_ra.recommended_action = calc["recommended_action"]
        existing_ra.methodology_version = calc["methodology_version"]
        existing_ra.factor_breakdown = calc["components"]
        ra = existing_ra
    else:
        ra = RiskAssessment(
            inspection_id=fi.id,
            assessor_id=current_user.id,
            failure_likelihood_score=calc["failure_likelihood_score"],
            impact_severity_score=calc["impact_severity_score"],
            target_rating_score=calc["target_rating_score"],
            composite_risk_score=calc["composite_risk_score"],
            risk_tier=calc["risk_tier"],
            recommended_action=calc["recommended_action"],
            methodology_version=calc["methodology_version"],
            factor_breakdown=calc["components"],
        )
        db.add(ra)
    db.flush()

    record_id_str = str(ra.id)
    ref = f"RA-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(2).upper()}"
    if _has_table(db, "risk_assessment_records"):
        # Preserve prior assessments instead of overwriting history
        old_actives = (
            db.query(RiskAssessmentRecord)
            .filter(
                RiskAssessmentRecord.inspection_id == fi.id,
                RiskAssessmentRecord.is_active.is_(True),
            )
            .all()
        )
        new_rec = RiskAssessmentRecord(
            assessment_reference=ref,
            risk_assessment_id=ra.id,
            inspection_id=fi.id,
            tree_id=fi.tree_id,
            report_id=fi.report_id,
            assessor_id=current_user.id,
            assessment_status="calculated",
            review_status="pending_review",
            methodology_version=calc["methodology_version"],
            input_snapshot=calc["input_snapshot"],
            calculation_result=calc,
            composite_risk_score=calc["composite_risk_score"],
            risk_tier=calc["risk_tier"],
            recommended_action=calc["recommended_action"],
            explanation_text=calc["explanation"],
            is_active=True,
        )
        db.add(new_rec)
        db.flush()
        for old in old_actives:
            old.is_active = False
            if old.assessment_status != "draft":
                old.assessment_status = "superseded"
            old.superseded_by_id = new_rec.id
        record_id_str = str(new_rec.id)

    # Update linked Page 5 CaseWorkflow & Page 6 InspectionTask
    if _has_table(db, "inspection_tasks"):
        task = db.query(InspectionTask).filter(InspectionTask.field_inspection_id == fi.id).first()
        if task:
            task.status = "assessment_completed"

    if fi.report_id and _has_table(db, "case_workflows"):
        wf = db.query(CaseWorkflow).filter(CaseWorkflow.report_id == fi.report_id).first()
        if wf:
            wf.internal_status = (
                "awaiting_risk_review" if calc.get("requires_manual_review") else "assessment_completed"
            )

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="risk_assessment_calculated",
            entity_type="risk_assessment",
            entity_id=record_id_str,
            details={
                "inspection_id": str(fi.id),
                "tree_id": str(fi.tree_id),
                "methodology_version": calc["methodology_version"],
                "composite_risk_score": calc["composite_risk_score"],
                "risk_tier": calc["risk_tier"],
                "superseded_record": str(prev_rec.id) if prev_rec else None,
            },
        )
    )
    db.commit()

    return {
        "assessment_id": record_id_str,
        "assessment_reference": ref,
        "risk_assessment_id": str(ra.id),
        "inspection_id": str(fi.id),
        "tree_id": str(fi.tree_id),
        **calc,
    }


@router.post("/{assessment_id}/review")
def review_risk_assessment(
    assessment_id: UUID,
    payload: RiskAssessmentReviewPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    rec, _, fi = _resolve_target(db, assessment_id)
    if not rec:
        raise HTTPException(
            status_code=400,
            detail="Run and store a risk assessment calculation before recording professional review",
        )

    now = datetime.now(timezone.utc)
    rec.reviewer_id = current_user.id
    rec.review_notes = payload.review_notes.strip()
    rec.reviewed_at = now

    if payload.decision == "approve":
        rec.review_status = "approved"
        rec.assessment_status = "reviewed"
        next_case_status = "awaiting_decision"
    elif payload.decision == "request_clarification":
        rec.review_status = "clarification_requested"
        rec.assessment_status = "submitted"
        next_case_status = "awaiting_risk_review"
    else:
        rec.review_status = "returned_for_inspection"
        rec.assessment_status = "returned"
        next_case_status = "inspection_assigned"

    if _has_table(db, "inspection_tasks") and payload.decision == "return_for_inspection":
        task = db.query(InspectionTask).filter(InspectionTask.field_inspection_id == fi.id).first()
        if task:
            task.status = "returned"

    if fi.report_id and _has_table(db, "case_workflows"):
        wf = db.query(CaseWorkflow).filter(CaseWorkflow.report_id == fi.report_id).first()
        if wf:
            wf.internal_status = next_case_status

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action=f"risk_assessment_{payload.decision}",
            entity_type="risk_assessment",
            entity_id=str(rec.id),
            details={"review_notes": rec.review_notes, "inspection_id": str(fi.id)},
        )
    )
    db.commit()
    return {
        "id": str(rec.id),
        "assessment_status": rec.assessment_status,
        "review_status": rec.review_status,
        "reviewed_at": now.isoformat(),
    }


@router.post("/{assessment_id}/request-reinspection")
def request_reinspection_from_assessment(
    assessment_id: UUID,
    payload: RiskReinspectionRequestPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    return review_risk_assessment(
        assessment_id=assessment_id,
        payload=RiskAssessmentReviewPayload(
            decision="return_for_inspection",
            review_notes=payload.reason,
        ),
        db=db,
        current_user=current_user,
    )


@router.get("/{assessment_id}/explanation")
def get_assessment_explanation(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    rec, ra, _ = _resolve_target(db, assessment_id)
    if rec and rec.calculation_result:
        return {
            "assessment_id": str(rec.id),
            "assessment_reference": rec.assessment_reference,
            "methodology_version": rec.methodology_version,
            "formula": rec.calculation_result.get("formula"),
            "input_snapshot": rec.input_snapshot,
            "components": rec.calculation_result.get("components"),
            "classification_rule": rec.calculation_result.get("classification_rule"),
            "explanation": rec.explanation_text,
            "calculated_at": rec.calculation_result.get("calculated_at") or rec.created_at.isoformat(),
            "safety_disclaimer": SAFETY_DISCLAIMER,
        }
    if ra:
        return {
            "assessment_id": str(ra.id),
            "assessment_reference": f"RA-{str(ra.id)[:8].upper()}",
            "methodology_version": ra.methodology_version,
            "formula": (
                f"Composite = ({ra.failure_likelihood_score} × {ra.impact_severity_score}) "
                f"+ {ra.target_rating_score} = {ra.composite_risk_score}"
            ),
            "components": ra.factor_breakdown,
            "explanation": f"Computed under {ra.methodology_version} with composite score {ra.composite_risk_score}.",
            "calculated_at": ra.created_at.isoformat(),
            "safety_disclaimer": SAFETY_DISCLAIMER,
        }
    raise HTTPException(status_code=404, detail="No calculated risk explanation recorded for this inspection")
