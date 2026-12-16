import secrets
from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, inspect
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional, require_roles
from app.core.database import get_db
from app.models import (
    AuditLog,
    CaseWorkflow,
    CitizenReport,
    FieldInspection,
    ReportStatus,
    RiskAssessment,
    Tree,
    User,
    UserRole,
    WorkOrder,
    WorkOrderStatus,
)
from app.services.cases import compute_operational_priority
from app.schemas import (
    CitizenReportCreate,
    CitizenReportOut,
    InspectionCreate,
    UserOut,
    WorkOrderCreate,
    WorkOrderVerify,
)
from app.services.risk import calculate_bengaluru_tree_risk

router = APIRouter(tags=["Case Operations & Workflows"])


@router.post("/reports", response_model=CitizenReportOut, status_code=status.HTTP_201_CREATED)
def submit_report(
    payload: CitizenReportCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    ref = f"CG-{secrets.token_hex(3).upper()}"
    report = CitizenReport(
        reference_code=ref,
        tree_id=payload.tree_id,
        reporter_user_id=current_user.id if current_user else None,
        category=payload.category,
        description=payload.description,
        latitude=payload.latitude,
        longitude=payload.longitude,
        ward_name=payload.ward_name,
        evidence_urls=payload.evidence_urls,
        status=ReportStatus.SUBMITTED,
    )
    db.add(report)
    db.flush()
    if inspect(db.get_bind()).has_table("case_workflows"):
        level, score, reasons = compute_operational_priority(report)
        report.priority = level
        db.add(
            CaseWorkflow(
                report_id=report.id,
                internal_status="submitted",
                operational_priority=level,
                priority_score=score,
                priority_reasons=reasons,
            )
        )
    db.add(
        AuditLog(
            actor_user_id=current_user.id if current_user else None,
            action="report_submitted",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"reference_code": ref, "category": payload.category},
        )
    )
    db.commit()
    db.refresh(report)
    return report


@router.get("/track/{reference_code}", response_model=CitizenReportOut)
def track_report(reference_code: str, db: Session = Depends(get_db)):
    report = (
        db.query(CitizenReport)
        .filter(CitizenReport.reference_code == reference_code.upper())
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report reference not found")
    return report


@router.get("/reports", response_model=List[CitizenReportOut])
def list_reports(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(
        require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)
    ),
):
    q = db.query(CitizenReport).order_by(CitizenReport.created_at.desc())
    if status_filter:
        q = q.filter(CitizenReport.status == status_filter)
    return q.limit(200).all()


@router.post("/reports/{report_id}/triage", response_model=CitizenReportOut)
def triage_report(
    report_id: UUID,
    priority: str = "normal",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    report = db.query(CitizenReport).filter(CitizenReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = ReportStatus.TRIAGED
    report.priority = priority
    report.assigned_coordinator_id = current_user.id
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="report_triaged",
            entity_type="citizen_report",
            entity_id=str(report.id),
            details={"priority": priority},
        )
    )
    db.commit()
    db.refresh(report)
    return report


@router.get("/inspections")
def list_inspections(
    db: Session = Depends(get_db),
    _: User = Depends(
        require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)
    ),
):
    rows = db.query(FieldInspection).order_by(FieldInspection.inspected_at.desc()).limit(200).all()
    return [
        {
            "id": str(i.id),
            "tree_id": str(i.tree_id),
            "report_id": str(i.report_id) if i.report_id else None,
            "trunk_condition": i.trunk_condition,
            "root_zone_condition": i.root_zone_condition,
            "canopy_dieback_pct": i.canopy_dieback_pct,
            "lean_angle_deg": i.lean_angle_deg,
            "pest_or_disease_signs": i.pest_or_disease_signs,
            "target_occupancy": i.target_occupancy,
            "inspection_notes": i.inspection_notes,
            "inspected_at": i.inspected_at.isoformat(),
            "risk_tier": i.risk_assessment.risk_tier if i.risk_assessment else None,
            "composite_risk_score": i.risk_assessment.composite_risk_score if i.risk_assessment else None,
        }
        for i in rows
    ]


@router.post("/inspections", status_code=status.HTTP_201_CREATED)
def create_inspection_and_risk(
    payload: InspectionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.INSPECTOR, UserRole.COORDINATOR, UserRole.ADMIN)),
):
    tree = db.query(Tree).filter(Tree.id == payload.tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    inspection = FieldInspection(
        tree_id=payload.tree_id,
        report_id=payload.report_id,
        inspector_id=current_user.id,
        inspection_notes=payload.inspection_notes,
        trunk_condition=payload.trunk_condition,
        root_zone_condition=payload.root_zone_condition,
        canopy_dieback_pct=payload.canopy_dieback_pct,
        lean_angle_deg=payload.lean_angle_deg,
        pest_or_disease_signs=payload.pest_or_disease_signs,
        target_occupancy=payload.target_occupancy,
    )
    db.add(inspection)
    db.flush()

    (
        failure_likelihood,
        impact_severity,
        target_rating,
        composite,
        tier,
        action,
        breakdown,
    ) = calculate_bengaluru_tree_risk(
        trunk_condition=payload.trunk_condition,
        root_zone_condition=payload.root_zone_condition,
        canopy_dieback_pct=payload.canopy_dieback_pct,
        lean_angle_deg=payload.lean_angle_deg,
        pest_or_disease_signs=payload.pest_or_disease_signs,
        target_occupancy=payload.target_occupancy,
    )

    risk = RiskAssessment(
        inspection_id=inspection.id,
        assessor_id=current_user.id,
        failure_likelihood_score=failure_likelihood,
        impact_severity_score=impact_severity,
        target_rating_score=target_rating,
        composite_risk_score=composite,
        risk_tier=tier,
        recommended_action=action,
        factor_breakdown=breakdown,
    )
    db.add(risk)

    if payload.report_id:
        report = db.query(CitizenReport).filter(CitizenReport.id == payload.report_id).first()
        if report:
            report.status = ReportStatus.INSPECTED

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="inspection_and_risk_recorded",
            entity_type="field_inspection",
            entity_id=str(inspection.id),
            details={"risk_tier": tier, "composite_risk_score": composite},
        )
    )
    db.commit()
    return {
        "inspection_id": str(inspection.id),
        "risk_assessment_id": str(risk.id),
        "composite_risk_score": composite,
        "risk_tier": tier,
        "recommended_action": action,
        "factor_breakdown": breakdown,
    }


@router.get("/work-orders")
def list_work_orders(
    db: Session = Depends(get_db),
    _: User = Depends(
        require_roles(
            UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.MAINTENANCE, UserRole.ADMIN
        )
    ),
):
    rows = db.query(WorkOrder).order_by(WorkOrder.created_at.desc()).limit(200).all()
    return [
        {
            "id": str(w.id),
            "tree_id": str(w.tree_id),
            "report_id": str(w.report_id) if w.report_id else None,
            "risk_assessment_id": str(w.risk_assessment_id) if w.risk_assessment_id else None,
            "title": w.title,
            "action_type": w.action_type,
            "instructions": w.instructions,
            "status": w.status.value,
            "completion_notes": w.completion_notes,
            "verified_at": w.verified_at.isoformat() if w.verified_at else None,
            "created_at": w.created_at.isoformat(),
        }
        for w in rows
    ]


@router.get("/work-orders/{work_order_id}")
def get_work_order(
    work_order_id: UUID,
    db: Session = Depends(get_db),
    _: User = Depends(
        require_roles(
            UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.MAINTENANCE, UserRole.ADMIN
        )
    ),
):
    w = db.query(WorkOrder).filter(WorkOrder.id == work_order_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Work order not found")
    return {
        "id": str(w.id),
        "tree_id": str(w.tree_id),
        "report_id": str(w.report_id) if w.report_id else None,
        "risk_assessment_id": str(w.risk_assessment_id) if w.risk_assessment_id else None,
        "title": w.title,
        "action_type": w.action_type,
        "instructions": w.instructions,
        "status": w.status.value,
        "completion_notes": w.completion_notes,
        "completion_evidence_urls": w.completion_evidence_urls,
        "verified_at": w.verified_at.isoformat() if w.verified_at else None,
        "created_at": w.created_at.isoformat(),
    }


@router.post("/work-orders", status_code=status.HTTP_201_CREATED)
def create_work_order(
    payload: WorkOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.ADMIN)),
):
    wo = WorkOrder(
        tree_id=payload.tree_id,
        report_id=payload.report_id,
        risk_assessment_id=payload.risk_assessment_id,
        title=payload.title,
        action_type=payload.action_type,
        instructions=payload.instructions,
        status=WorkOrderStatus.OPEN,
    )
    db.add(wo)
    if payload.report_id:
        report = db.query(CitizenReport).filter(CitizenReport.id == payload.report_id).first()
        if report:
            report.status = ReportStatus.WORK_ORDER_CREATED
    db.flush()
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="work_order_created",
            entity_type="work_order",
            entity_id=str(wo.id),
            details={"title": payload.title},
        )
    )
    db.commit()
    return {"id": str(wo.id), "status": wo.status.value, "title": wo.title}


@router.post("/work-orders/{work_order_id}/verify")
def verify_work_order(
    work_order_id: UUID,
    payload: WorkOrderVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.COORDINATOR, UserRole.INSPECTOR, UserRole.ADMIN)
    ),
):
    wo = db.query(WorkOrder).filter(WorkOrder.id == work_order_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")

    wo.completion_notes = payload.completion_notes
    wo.completion_evidence_urls = payload.completion_evidence_urls
    wo.verified_by_id = current_user.id
    wo.verified_at = datetime.now(timezone.utc)
    wo.status = WorkOrderStatus.VERIFIED if payload.approve else WorkOrderStatus.REJECTED

    if payload.approve and wo.report_id:
        report = db.query(CitizenReport).filter(CitizenReport.id == wo.report_id).first()
        if report:
            report.status = ReportStatus.VERIFIED

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="work_order_verified",
            entity_type="work_order",
            entity_id=str(wo.id),
            details={"approved": payload.approve},
        )
    )
    db.commit()
    return {"id": str(wo.id), "status": wo.status.value}


@router.get("/audit")
def list_audit_logs(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN, UserRole.COORDINATOR)),
):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return [
        {
            "id": str(a.id),
            "action": a.action,
            "entity_type": a.entity_type,
            "entity_id": a.entity_id,
            "details": a.details,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]


@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    return db.query(User).order_by(User.created_at.desc()).all()
