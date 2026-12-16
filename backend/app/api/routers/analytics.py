from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user_optional
from app.core.database import get_db
from app.services.taxonomy import classify_species_origin as _classify_species_origin
from app.models import (
    AuditLog,
    CitizenReport,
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

router = APIRouter(prefix="/analytics", tags=["Command Centre Analytics"])

REPORT_OVERDUE_DAYS = 7
WORK_ORDER_OVERDUE_DAYS = 14


def _resolve_access_scope(user: Optional[User]) -> str:
    if not user:
        return "public"
    if user.role in (UserRole.ADMIN, UserRole.COORDINATOR):
        return "full"
    if user.role == UserRole.INSPECTOR:
        return "inspector"
    if user.role == UserRole.MAINTENANCE:
        return "maintenance"
    if user.role == UserRole.RESEARCHER:
        return "researcher"
    return "public"


def _parse_date_range(
    date_range: str,
    start_date: Optional[str],
    end_date: Optional[str],
) -> Tuple[Optional[datetime], Optional[datetime]]:
    now = datetime.now(timezone.utc)
    start_dt: Optional[datetime] = None
    end_dt: Optional[datetime] = None

    normalized = (date_range or "all").strip().lower()
    if normalized == "7d":
        start_dt = now - timedelta(days=7)
    elif normalized == "30d":
        start_dt = now - timedelta(days=30)
    elif normalized == "90d":
        start_dt = now - timedelta(days=90)
    elif normalized == "1y":
        start_dt = now - timedelta(days=365)
    elif normalized != "all":
        raise HTTPException(status_code=400, detail=f"Unsupported date_range '{date_range}'")

    if start_date:
        try:
            parsed = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            start_dt = parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid start_date ISO format") from exc

    if end_date:
        try:
            parsed = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            end_dt = parsed
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid end_date ISO format") from exc

    return start_dt, end_dt


def _clean_locality(locality: Optional[str]) -> Optional[str]:
    if not locality:
        return None
    stripped = locality.strip()
    if not stripped or stripped.lower() == "all":
        return None
    return stripped


def _tree_locality_clause(locality: str):
    loc = locality.lower()
    return or_(
        func.lower(func.trim(Tree.ward_name)) == loc,
        func.lower(func.trim(Tree.locality)) == loc,
    )


def _apply_tree_scope(query, locality: Optional[str], include_simulated: bool):
    if not include_simulated:
        query = query.filter(Tree.is_simulated.is_(False))
    if locality:
        query = query.filter(_tree_locality_clause(locality))
    return query


def _apply_report_scope(
    query,
    locality: Optional[str],
    include_simulated: bool,
    start_dt: Optional[datetime],
    end_dt: Optional[datetime],
):
    if not include_simulated:
        query = query.filter(CitizenReport.is_simulated.is_(False))
    if locality:
        loc = locality.lower()
        matching_tree_ids = [
            row[0] for row in query.session.query(Tree.id).filter(_tree_locality_clause(locality)).all()
        ]
        if matching_tree_ids:
            query = query.filter(
                or_(
                    func.lower(func.trim(CitizenReport.ward_name)) == loc,
                    CitizenReport.tree_id.in_(matching_tree_ids),
                )
            )
        else:
            query = query.filter(func.lower(func.trim(CitizenReport.ward_name)) == loc)
    if start_dt:
        query = query.filter(CitizenReport.created_at >= start_dt)
    if end_dt:
        query = query.filter(CitizenReport.created_at <= end_dt)
    return query


def _latest_timestamp(db: Session) -> Optional[str]:
    candidates = [
        db.query(func.max(DatasetRelease.created_at)).scalar(),
        db.query(func.max(Tree.updated_at)).scalar(),
        db.query(func.max(CitizenReport.updated_at)).scalar(),
        db.query(func.max(FieldInspection.inspected_at)).scalar(),
        db.query(func.max(WorkOrder.updated_at)).scalar(),
        db.query(func.max(GreenPulseAssessment.created_at)).scalar(),
    ]
    valid = [c for c in candidates if c is not None]
    if not valid:
        return None
    latest = max(valid)
    return latest.isoformat()


@router.get("/overview")
def get_command_centre_overview(
    locality: Optional[str] = None,
    date_range: str = "all",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    include_simulated: bool = True,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    loc = _clean_locality(locality)
    start_dt, end_dt = _parse_date_range(date_range, start_date, end_date)

    # Distinct localities from trees, reports, and GreenPulse assessments
    ward_rows_all = db.query(Tree.ward_name).filter(Tree.ward_name.isnot(None)).distinct().all()
    report_wards_all = (
        db.query(CitizenReport.ward_name).filter(CitizenReport.ward_name.isnot(None)).distinct().all()
    )
    gp_wards_all = (
        db.query(GreenPulseAssessment.locality_name)
        .filter(GreenPulseAssessment.locality_name.isnot(None))
        .distinct()
        .all()
    )
    available_localities = sorted(
        {
            w[0].strip()
            for w in (*ward_rows_all, *report_wards_all, *gp_wards_all)
            if w[0] and w[0].strip()
        }
    )

    tree_q = _apply_tree_scope(db.query(Tree), loc, include_simulated)
    total_trees = tree_q.count()
    simulated_trees = tree_q.filter(Tree.is_simulated.is_(True)).count()
    official_trees = total_trees - simulated_trees

    inspected_tree_ids_subq = db.query(FieldInspection.tree_id).distinct()
    trees_with_health_records = tree_q.filter(
        or_(
            (Tree.health_status.isnot(None) & (func.trim(Tree.health_status) != "")),
            Tree.id.in_(inspected_tree_ids_subq),
        )
    ).count()

    # Reports count (aggregate count is public-safe; operational breakdown requires staff role)
    report_q = _apply_report_scope(db.query(CitizenReport), loc, include_simulated, start_dt, end_dt)
    total_reports = report_q.count()

    # Inspections & Risk
    insp_q = db.query(FieldInspection).join(Tree, FieldInspection.tree_id == Tree.id)
    if not include_simulated:
        insp_q = insp_q.filter(Tree.is_simulated.is_(False))
    if loc:
        insp_q = insp_q.filter(_tree_locality_clause(loc))
    if start_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at >= start_dt)
    if end_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at <= end_dt)
    total_inspections = insp_q.count()

    pending_inspections_count = report_q.filter(
        CitizenReport.status.in_(
            [ReportStatus.SUBMITTED, ReportStatus.TRIAGED, ReportStatus.INSPECTION_SCHEDULED]
        )
    ).count()

    risk_q = (
        db.query(RiskAssessment)
        .join(FieldInspection, RiskAssessment.inspection_id == FieldInspection.id)
        .join(Tree, FieldInspection.tree_id == Tree.id)
    )
    if not include_simulated:
        risk_q = risk_q.filter(Tree.is_simulated.is_(False))
    if loc:
        risk_q = risk_q.filter(_tree_locality_clause(loc))
    if start_dt:
        risk_q = risk_q.filter(RiskAssessment.created_at >= start_dt)
    if end_dt:
        risk_q = risk_q.filter(RiskAssessment.created_at <= end_dt)
    high_priority_risk_count = risk_q.filter(
        func.lower(RiskAssessment.risk_tier).in_(["high", "critical", "very_high"])
    ).count()

    # Work orders
    wo_q = db.query(WorkOrder).join(Tree, WorkOrder.tree_id == Tree.id)
    if not include_simulated:
        wo_q = wo_q.filter(Tree.is_simulated.is_(False))
    if loc:
        wo_q = wo_q.filter(_tree_locality_clause(loc))
    if start_dt:
        wo_q = wo_q.filter(WorkOrder.created_at >= start_dt)
    if end_dt:
        wo_q = wo_q.filter(WorkOrder.created_at <= end_dt)

    open_work_orders_count = wo_q.filter(
        WorkOrder.status.in_(
            [WorkOrderStatus.OPEN, WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS]
        )
    ).count()
    verified_interventions_count = wo_q.filter(
        WorkOrder.status == WorkOrderStatus.VERIFIED
    ).count()

    # Ward breakdown (always scoped by include_simulated + optional locality)
    ward_q = db.query(Tree.ward_name, func.count(Tree.id))
    if not include_simulated:
        ward_q = ward_q.filter(Tree.is_simulated.is_(False))
    if loc:
        ward_q = ward_q.filter(_tree_locality_clause(loc))
    ward_rows = (
        ward_q.group_by(Tree.ward_name).order_by(func.count(Tree.id).desc()).limit(10).all()
    )

    # Dataset release metadata
    active_release_q = db.query(DatasetRelease).filter(DatasetRelease.is_active.is_(True))
    if not include_simulated:
        active_release_q = active_release_q.filter(DatasetRelease.is_simulated.is_(False))
    active_release = active_release_q.order_by(DatasetRelease.created_at.desc()).first()
    total_releases = db.query(func.count(DatasetRelease.id)).scalar() or 0

    can_view_ops_queues = scope in ("full", "inspector")
    can_view_maintenance = scope in ("full", "inspector", "maintenance")
    can_view_risk = scope in ("full", "inspector", "researcher")

    return {
        "access_scope": scope,
        "filters_applied": {
            "locality": loc or "all",
            "date_range": date_range,
            "start_date": start_dt.isoformat() if start_dt else None,
            "end_date": end_dt.isoformat() if end_dt else None,
            "include_simulated": include_simulated,
        },
        "available_localities": available_localities,
        "dataset_meta": {
            "active_release_name": active_release.name if active_release else None,
            "version": active_release.version if active_release else None,
            "provenance_type": active_release.provenance_type.value if active_release else None,
            "source_authority": active_release.source_authority if active_release else None,
            "source_date": active_release.source_date if active_release else None,
            "is_simulated": active_release.is_simulated if active_release else False,
            "total_releases": total_releases,
        },
        "last_updated_at": _latest_timestamp(db),
        "kpis": {
            "total_trees": total_trees,
            "official_trees": official_trees,
            "simulated_trees": simulated_trees,
            "trees_with_health_records": trees_with_health_records,
            "citizen_reports_received": total_reports,
            "pending_inspections": pending_inspections_count if can_view_ops_queues else None,
            "high_priority_risk_assessments": high_priority_risk_count if can_view_risk else None,
            "open_work_orders": open_work_orders_count if can_view_maintenance else None,
            "verified_interventions": verified_interventions_count,
        },
        # Backwards-compatible top-level keys
        "total_trees": total_trees,
        "simulated_trees": simulated_trees,
        "official_trees": official_trees,
        "total_reports": total_reports,
        "total_inspections": total_inspections if (can_view_ops_queues or scope == "researcher") else 0,
        "open_work_orders": open_work_orders_count if can_view_maintenance else 0,
        "ward_breakdown": [
            {"ward": w or "Unspecified", "trees": count} for w, count in ward_rows
        ],
    }


@router.get("/species")
def get_species_analytics(
    locality: Optional[str] = None,
    include_simulated: bool = True,
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    loc = _clean_locality(locality)
    tree_q = _apply_tree_scope(db.query(Tree), loc, include_simulated)

    rows = (
        tree_q.with_entities(
            Tree.species_common,
            Tree.species_scientific,
            func.count(Tree.id).label("cnt"),
        )
        .group_by(Tree.species_common, Tree.species_scientific)
        .order_by(func.count(Tree.id).desc())
        .all()
    )

    species_list = []
    for common, sci, cnt in rows[:limit]:
        display_name = common or sci or "Unclassified species"
        species_list.append(
            {
                "species_name": display_name,
                "species_common": common,
                "species_scientific": sci,
                "count": cnt,
                "native_status": _classify_species_origin(sci, common),
            }
        )

    latest_tree = _apply_tree_scope(
        db.query(func.max(Tree.created_at)), loc, include_simulated
    ).scalar()

    return {
        "species": species_list,
        "distinct_species_count": len(rows),
        "metadata": {
            "source": "CanopyGuard Tree Registry",
            "observation_date": latest_tree.date().isoformat() if latest_tree else None,
            "locality": loc or "All Bengaluru",
        },
    }


@router.get("/health-distribution")
def get_health_distribution(
    locality: Optional[str] = None,
    include_simulated: bool = True,
    db: Session = Depends(get_db),
):
    loc = _clean_locality(locality)
    tree_q = _apply_tree_scope(db.query(Tree), loc, include_simulated)
    total = tree_q.count()

    rows = (
        tree_q.with_entities(Tree.health_status, func.count(Tree.id))
        .group_by(Tree.health_status)
        .order_by(func.count(Tree.id).desc())
        .all()
    )

    distribution = []
    recorded_count = 0
    missing_count = 0
    for status_val, cnt in rows:
        cleaned = status_val.strip() if status_val and status_val.strip() else None
        if cleaned is None:
            missing_count += cnt
            label = "Not recorded"
        else:
            recorded_count += cnt
            label = cleaned
        distribution.append(
            {
                "status": label,
                "count": cnt,
                "percentage": round((cnt / total) * 100, 1) if total > 0 else 0.0,
            }
        )

    latest_tree = _apply_tree_scope(
        db.query(func.max(Tree.updated_at)), loc, include_simulated
    ).scalar()

    return {
        "distribution": distribution,
        "recorded_count": recorded_count,
        "missing_count": missing_count,
        "total_count": total,
        "metadata": {
            "source": "CanopyGuard Tree Registry (health_status field)",
            "observation_date": latest_tree.date().isoformat() if latest_tree else None,
            "locality": loc or "All Bengaluru",
        },
    }


@router.get("/tree-population")
def get_tree_population_analytics(
    locality: Optional[str] = None,
    date_range: str = "all",
    include_simulated: bool = True,
    db: Session = Depends(get_db),
):
    loc = _clean_locality(locality)
    start_dt, end_dt = _parse_date_range(date_range, None, None)

    tree_q = _apply_tree_scope(db.query(Tree), loc, include_simulated)
    trees = tree_q.all()

    # 1. Observations over time (monthly buckets from tree records & field inspections)
    insp_q = db.query(FieldInspection).join(Tree, FieldInspection.tree_id == Tree.id)
    if not include_simulated:
        insp_q = insp_q.filter(Tree.is_simulated.is_(False))
    if loc:
        insp_q = insp_q.filter(_tree_locality_clause(loc))
    if start_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at >= start_dt)
    if end_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at <= end_dt)
    inspections = insp_q.all()

    timeline_map: Dict[str, Dict[str, int]] = {}
    for t in trees:
        if start_dt and t.created_at < start_dt:
            continue
        if end_dt and t.created_at > end_dt:
            continue
        period = t.created_at.strftime("%Y-%m")
        bucket = timeline_map.setdefault(period, {"tree_records": 0, "field_inspections": 0})
        bucket["tree_records"] += 1

    for i in inspections:
        period = i.inspected_at.strftime("%Y-%m")
        bucket = timeline_map.setdefault(period, {"tree_records": 0, "field_inspections": 0})
        bucket["field_inspections"] += 1

    observations_over_time = [
        {
            "period": period,
            "tree_records": counts["tree_records"],
            "field_inspections": counts["field_inspections"],
        }
        for period, counts in sorted(timeline_map.items())
    ]

    # 2. Crown-density / canopy diameter distribution (only from measured values)
    canopy_vals = [t.canopy_diameter_m for t in trees if t.canopy_diameter_m is not None and t.canopy_diameter_m >= 0]
    crown_bins = [
        ("0–3 m", 0.0, 3.0),
        ("3–6 m", 3.0, 6.0),
        ("6–10 m", 6.0, 10.0),
        ("10–15 m", 10.0, 15.0),
        ("15+ m", 15.0, float("inf")),
    ]
    crown_distribution: List[Dict[str, Any]] = []
    if canopy_vals:
        for label, low, high in crown_bins:
            cnt = sum(1 for v in canopy_vals if low <= v < high)
            crown_distribution.append({"bin_label": label, "count": cnt})

    # 3. Ward comparison (official vs simulated + health records)
    ward_map: Dict[str, Dict[str, int]] = {}
    for t in trees:
        w = t.ward_name or "Unspecified"
        entry = ward_map.setdefault(
            w, {"official_trees": 0, "simulated_trees": 0, "total_trees": 0, "with_health_records": 0}
        )
        entry["total_trees"] += 1
        if t.is_simulated:
            entry["simulated_trees"] += 1
        else:
            entry["official_trees"] += 1
        if t.health_status and t.health_status.strip():
            entry["with_health_records"] += 1

    ward_comparison = [
        {"ward": ward, **vals}
        for ward, vals in sorted(ward_map.items(), key=lambda x: x[1]["total_trees"], reverse=True)[:12]
    ]

    # 4. Native vs Non-native distribution
    native_counts = {"Native": 0, "Non-native": 0, "Unverified taxonomy": 0}
    for t in trees:
        origin = _classify_species_origin(t.species_scientific, t.species_common)
        native_counts[origin] += 1

    verified_taxonomy_count = native_counts["Native"] + native_counts["Non-native"]
    native_distribution = {
        "verified_taxonomy_count": verified_taxonomy_count,
        "native_count": native_counts["Native"],
        "non_native_count": native_counts["Non-native"],
        "unverified_count": native_counts["Unverified taxonomy"],
        "breakdown": [
            {
                "category": "Origin Share",
                "native": native_counts["Native"],
                "non_native": native_counts["Non-native"],
                "unverified": native_counts["Unverified taxonomy"],
            }
        ]
        if len(trees) > 0
        else [],
    }

    latest_dt = max((t.updated_at for t in trees), default=None)

    return {
        "observations_over_time": observations_over_time,
        "crown_density_distribution": crown_distribution,
        "crown_measured_count": len(canopy_vals),
        "ward_comparison": ward_comparison,
        "native_distribution": native_distribution,
        "metadata": {
            "source": "CanopyGuard Tree Registry & Field Inspections",
            "observation_date": latest_dt.date().isoformat() if latest_dt else None,
            "total_records": len(trees),
            "locality": loc or "All Bengaluru",
        },
    }


@router.get("/reports")
def get_reports_analytics(
    locality: Optional[str] = None,
    date_range: str = "all",
    include_simulated: bool = True,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = Query("created_at", pattern="^(created_at|reference_code|status|priority|ward_name|category)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    loc = _clean_locality(locality)
    start_dt, end_dt = _parse_date_range(date_range, None, None)

    base_q = _apply_report_scope(db.query(CitizenReport), loc, include_simulated, start_dt, end_dt)

    now = datetime.now(timezone.utc)
    overdue_cutoff = now - timedelta(days=REPORT_OVERDUE_DAYS)

    new_reports = base_q.filter(CitizenReport.status == ReportStatus.SUBMITTED).count()
    awaiting_review = base_q.filter(
        CitizenReport.status.in_([ReportStatus.SUBMITTED, ReportStatus.TRIAGED])
    ).count()
    assigned = base_q.filter(CitizenReport.assigned_coordinator_id.isnot(None)).count()
    requiring_inspection = base_q.filter(
        CitizenReport.status.in_(
            [ReportStatus.SUBMITTED, ReportStatus.TRIAGED, ReportStatus.INSPECTION_SCHEDULED]
        )
    ).count()
    resolved_cases = base_q.filter(
        CitizenReport.status.in_(
            [ReportStatus.COMPLETED, ReportStatus.VERIFIED, ReportStatus.CLOSED]
        )
    ).count()
    overdue_reports = base_q.filter(
        CitizenReport.status.in_(
            [ReportStatus.SUBMITTED, ReportStatus.TRIAGED, ReportStatus.INSPECTION_SCHEDULED]
        ),
        CitizenReport.created_at < overdue_cutoff,
    ).count()

    summary = {
        "total": base_q.count(),
        "new_reports": new_reports,
        "awaiting_review": awaiting_review,
        "assigned": assigned,
        "requiring_inspection": requiring_inspection,
        "resolved_cases": resolved_cases,
        "overdue_reports": overdue_reports,
        "overdue_threshold_days": REPORT_OVERDUE_DAYS,
    }

    if scope not in ("full", "inspector"):
        return {
            "restricted": True,
            "restriction_reason": "Individual citizen report records require Inspector, Coordinator, or Admin permissions.",
            "summary": summary,
            "items": [],
            "pagination": {"page": page, "page_size": page_size, "total_items": 0, "total_pages": 0},
        }

    filtered_q = base_q.options(joinedload(CitizenReport.tree))
    if status and status != "all":
        filtered_q = filtered_q.filter(CitizenReport.status == status)
    if priority and priority != "all":
        filtered_q = filtered_q.filter(func.lower(CitizenReport.priority) == priority.lower())
    if search and search.strip():
        term = f"%{search.strip()}%"
        filtered_q = filtered_q.filter(
            or_(
                CitizenReport.reference_code.ilike(term),
                CitizenReport.category.ilike(term),
                CitizenReport.ward_name.ilike(term),
                CitizenReport.description.ilike(term),
            )
        )

    sort_col_map = {
        "created_at": CitizenReport.created_at,
        "reference_code": CitizenReport.reference_code,
        "status": CitizenReport.status,
        "priority": CitizenReport.priority,
        "ward_name": CitizenReport.ward_name,
        "category": CitizenReport.category,
    }
    sort_col = sort_col_map[sort_by]
    filtered_q = filtered_q.order_by(sort_col.asc() if sort_dir == "asc" else sort_col.desc())

    total_items = filtered_q.count()
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    rows = filtered_q.offset((page - 1) * page_size).limit(page_size).all()

    items = []
    for r in rows:
        is_open = r.status in (
            ReportStatus.SUBMITTED,
            ReportStatus.TRIAGED,
            ReportStatus.INSPECTION_SCHEDULED,
        )
        is_overdue = bool(is_open and r.created_at < overdue_cutoff)
        items.append(
            {
                "id": str(r.id),
                "reference_code": r.reference_code,
                "tree_id": str(r.tree_id) if r.tree_id else None,
                "external_tree_id": r.tree.external_tree_id if r.tree else None,
                "category": r.category,
                "description": r.description,
                "locality": r.ward_name or (r.tree.ward_name if r.tree else None) or "Unspecified",
                "latitude": r.latitude,
                "longitude": r.longitude,
                "created_at": r.created_at.isoformat(),
                "status": r.status.value,
                "priority": r.priority,
                "is_overdue": is_overdue,
            }
        )

    return {
        "restricted": False,
        "summary": summary,
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": total_pages,
        },
    }


@router.get("/inspections")
def get_inspections_analytics(
    locality: Optional[str] = None,
    date_range: str = "all",
    include_simulated: bool = True,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    loc = _clean_locality(locality)
    start_dt, end_dt = _parse_date_range(date_range, None, None)

    if scope not in ("full", "inspector", "researcher"):
        return {
            "restricted": True,
            "restriction_reason": "Field inspection and risk assessment records require Inspector, Coordinator, Researcher, or Admin permissions.",
            "summary": None,
            "hazard_classifications": [],
            "recent_inspections": [],
            "concept_note": "Tree health status describes biological crown/foliage condition. Structural hazard ratings evaluate likelihood of failure and target impact.",
        }

    report_q = _apply_report_scope(db.query(CitizenReport), loc, include_simulated, start_dt, end_dt)
    pending_inspections = report_q.filter(
        CitizenReport.status.in_(
            [ReportStatus.SUBMITTED, ReportStatus.TRIAGED, ReportStatus.INSPECTION_SCHEDULED]
        )
    ).count()

    insp_q = (
        db.query(FieldInspection)
        .join(Tree, FieldInspection.tree_id == Tree.id)
        .options(joinedload(FieldInspection.risk_assessment), joinedload(FieldInspection.tree))
    )
    if not include_simulated:
        insp_q = insp_q.filter(Tree.is_simulated.is_(False))
    if loc:
        insp_q = insp_q.filter(_tree_locality_clause(loc))
    if start_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at >= start_dt)
    if end_dt:
        insp_q = insp_q.filter(FieldInspection.inspected_at <= end_dt)

    inspections = insp_q.order_by(FieldInspection.inspected_at.desc()).all()
    completed_inspections = len(inspections)
    with_risk = [i for i in inspections if i.risk_assessment is not None]

    tier_counts = {"critical": 0, "high": 0, "moderate": 0, "low": 0}
    reinspection_required = 0
    for i in with_risk:
        ra = i.risk_assessment
        assert ra is not None
        tier = (ra.risk_tier or "").lower()
        if tier in tier_counts:
            tier_counts[tier] += 1
        if tier in ("critical", "high", "moderate"):
            # Check if a verified work order closed this risk assessment
            closed = (
                db.query(WorkOrder)
                .filter(
                    WorkOrder.risk_assessment_id == ra.id,
                    WorkOrder.status == WorkOrderStatus.VERIFIED,
                )
                .first()
            )
            if not closed:
                reinspection_required += 1

    completeness_pct = (
        round((len(with_risk) / completed_inspections) * 100, 1)
        if completed_inspections > 0
        else None
    )

    recent_inspections = []
    if scope in ("full", "inspector"):
        for i in inspections[:8]:
            recent_inspections.append(
                {
                    "id": str(i.id),
                    "tree_id": str(i.tree_id),
                    "external_tree_id": i.tree.external_tree_id if i.tree else None,
                    "ward_name": i.tree.ward_name if i.tree else None,
                    "trunk_condition": i.trunk_condition,
                    "root_zone_condition": i.root_zone_condition,
                    "risk_tier": i.risk_assessment.risk_tier if i.risk_assessment else None,
                    "composite_risk_score": i.risk_assessment.composite_risk_score if i.risk_assessment else None,
                    "inspected_at": i.inspected_at.isoformat(),
                }
            )

    return {
        "restricted": False,
        "summary": {
            "pending_inspections": pending_inspections,
            "completed_inspections": completed_inspections,
            "reinspection_required": reinspection_required,
            "inspections_with_risk_assessment": len(with_risk),
            "completeness_pct": completeness_pct,
        },
        "hazard_classifications": [
            {"tier": "Critical", "key": "critical", "count": tier_counts["critical"]},
            {"tier": "High", "key": "high", "count": tier_counts["high"]},
            {"tier": "Moderate", "key": "moderate", "count": tier_counts["moderate"]},
            {"tier": "Low", "key": "low", "count": tier_counts["low"]},
        ],
        "recent_inspections": recent_inspections,
        "concept_note": "Tree health categories describe biological foliage/canopy condition. Structural hazard classifications reflect Bengaluru Urban Forest Manual on-site failure likelihood, impact severity, and target occupancy.",
    }


@router.get("/maintenance")
def get_maintenance_analytics(
    locality: Optional[str] = None,
    date_range: str = "all",
    include_simulated: bool = True,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    loc = _clean_locality(locality)
    start_dt, end_dt = _parse_date_range(date_range, None, None)

    if scope not in ("full", "inspector", "maintenance"):
        return {
            "restricted": True,
            "restriction_reason": "Maintenance work orders require Maintenance, Inspector, Coordinator, or Admin permissions.",
            "summary": None,
            "progress_chart": [],
            "overdue_tasks": [],
            "pagination": {"page": page, "page_size": page_size, "total_items": 0, "total_pages": 0},
        }

    wo_q = (
        db.query(WorkOrder, Tree)
        .join(Tree, WorkOrder.tree_id == Tree.id)
    )
    if not include_simulated:
        wo_q = wo_q.filter(Tree.is_simulated.is_(False))
    if loc:
        wo_q = wo_q.filter(_tree_locality_clause(loc))
    if start_dt:
        wo_q = wo_q.filter(WorkOrder.created_at >= start_dt)
    if end_dt:
        wo_q = wo_q.filter(WorkOrder.created_at <= end_dt)

    rows = wo_q.order_by(WorkOrder.created_at.desc()).all()

    counts = {
        WorkOrderStatus.OPEN: 0,
        WorkOrderStatus.ASSIGNED: 0,
        WorkOrderStatus.IN_PROGRESS: 0,
        WorkOrderStatus.COMPLETED: 0,
        WorkOrderStatus.VERIFIED: 0,
        WorkOrderStatus.REJECTED: 0,
    }
    now = datetime.now(timezone.utc)
    overdue_cutoff = now - timedelta(days=WORK_ORDER_OVERDUE_DAYS)
    overdue_all = []

    for wo, tree in rows:
        counts[wo.status] += 1
        if (
            wo.status in (WorkOrderStatus.OPEN, WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS)
            and wo.created_at < overdue_cutoff
        ):
            days_open = max(1, (now - wo.created_at).days)
            overdue_all.append(
                {
                    "id": str(wo.id),
                    "title": wo.title,
                    "action_type": wo.action_type,
                    "status": wo.status.value,
                    "tree_id": str(wo.tree_id),
                    "external_tree_id": tree.external_tree_id,
                    "ward_name": tree.ward_name or "Unspecified",
                    "created_at": wo.created_at.isoformat(),
                    "days_open": days_open,
                }
            )

    total_overdue = len(overdue_all)
    total_pages = (total_overdue + page_size - 1) // page_size if total_overdue > 0 else 0
    overdue_page = overdue_all[(page - 1) * page_size : page * page_size]

    return {
        "restricted": False,
        "summary": {
            "open": counts[WorkOrderStatus.OPEN],
            "assigned": counts[WorkOrderStatus.ASSIGNED],
            "in_progress": counts[WorkOrderStatus.IN_PROGRESS],
            "awaiting_verification": counts[WorkOrderStatus.COMPLETED],
            "verified": counts[WorkOrderStatus.VERIFIED],
            "rejected": counts[WorkOrderStatus.REJECTED],
            "overdue_threshold_days": WORK_ORDER_OVERDUE_DAYS,
        },
        "progress_chart": [
            {"stage": "Open", "status_key": "open", "count": counts[WorkOrderStatus.OPEN]},
            {"stage": "Assigned", "status_key": "assigned", "count": counts[WorkOrderStatus.ASSIGNED]},
            {"stage": "In Progress", "status_key": "in_progress", "count": counts[WorkOrderStatus.IN_PROGRESS]},
            {"stage": "Awaiting Verify", "status_key": "completed", "count": counts[WorkOrderStatus.COMPLETED]},
            {"stage": "Verified", "status_key": "verified", "count": counts[WorkOrderStatus.VERIFIED]},
        ],
        "overdue_tasks": overdue_page,
        "recent_work_orders": [
            {
                "id": str(wo.id),
                "title": wo.title,
                "action_type": wo.action_type,
                "status": wo.status.value,
                "tree_id": str(wo.tree_id),
                "external_tree_id": tree.external_tree_id,
                "ward_name": tree.ward_name or "Unspecified",
                "created_at": wo.created_at.isoformat(),
            }
            for wo, tree in rows[:6]
        ],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_overdue,
            "total_pages": total_pages,
        },
    }


@router.get("/environmental-attention")
def get_environmental_attention_localities(
    locality: Optional[str] = None,
    include_simulated: bool = True,
    db: Session = Depends(get_db),
):
    """
    Identify localities requiring environmental attention or expanded data coverage.
    Explicitly distinguishes missing indicator layers from verified environmental stress.
    """
    loc = _clean_locality(locality)
    tree_q = _apply_tree_scope(db.query(Tree), loc, include_simulated)
    trees = tree_q.all()

    gp_q = db.query(GreenPulseAssessment)
    if not include_simulated:
        gp_q = gp_q.filter(GreenPulseAssessment.is_simulated.is_(False))
    if loc:
        gp_q = gp_q.filter(func.lower(func.trim(GreenPulseAssessment.locality_name)) == loc.lower())
    gp_rows = gp_q.order_by(GreenPulseAssessment.created_at.desc()).all()

    gp_by_locality: Dict[str, GreenPulseAssessment] = {}
    for g in gp_rows:
        key = g.locality_name.strip().lower()
        if key not in gp_by_locality:
            gp_by_locality[key] = g

    by_ward: Dict[str, List[Tree]] = {}
    for t in trees:
        w = (t.ward_name or "Unspecified").strip()
        by_ward.setdefault(w, []).append(t)

    # Include localities that have a GreenPulse assessment even if 0 trees are recorded
    for g in gp_rows:
        w = g.locality_name.strip()
        by_ward.setdefault(w, [])

    results = []
    for ward_name, ward_trees in sorted(by_ward.items()):
        gp = gp_by_locality.get(ward_name.lower())
        indicators = gp.indicators if gp else {}

        tree_count = len(ward_trees)
        distinct_species = len(
            {
                (t.species_scientific or t.species_common).strip().lower()
                for t in ward_trees
                if t.species_scientific or t.species_common
            }
        )
        canopy_measured = [t.canopy_diameter_m for t in ward_trees if t.canopy_diameter_m is not None]
        avg_canopy_m = round(sum(canopy_measured) / len(canopy_measured), 1) if canopy_measured else None

        # Inspect GreenPulse stored layers honestly
        aq_info = indicators.get("air_quality_context", {})
        lst_info = indicators.get("land_surface_temp", {})
        access_info = indicators.get("green_space_access", {})

        aq_value = aq_info.get("value")
        lst_value = lst_info.get("value")
        access_value = access_info.get("value")

        active_layers = 0
        total_layers = 5
        if tree_count > 0:
            active_layers += 1  # Canopy / tree registry
        if distinct_species > 0:
            active_layers += 1  # Biodiversity species richness
        if lst_value is not None:
            active_layers += 1
        if aq_value is not None:
            active_layers += 1
        if access_value is not None:
            active_layers += 1

        attention_signals: List[str] = []
        data_gaps: List[str] = []

        if tree_count < 5:
            attention_signals.append(f"Low recorded tree density ({tree_count} records)")
        if distinct_species < 3:
            data_gaps.append(
                f"Insufficient biodiversity records ({distinct_species} distinct species recorded)"
            )
        if lst_value is None:
            data_gaps.append("Land-surface temperature layer not connected")
        elif isinstance(lst_value, (int, float)) and lst_value >= 34.0:
            attention_signals.append(f"Elevated LST ({lst_value}°C)")

        if aq_value is None:
            data_gaps.append("Air-quality station feed not connected")
        if access_value is None:
            data_gaps.append("Green-space accessibility layer pending")

        latest_tree_dt = max((t.updated_at for t in ward_trees), default=None)
        obs_date = (
            gp.created_at.date().isoformat()
            if gp
            else (latest_tree_dt.date().isoformat() if latest_tree_dt else None)
        )

        # Never label a locality "unhealthy" merely because an external layer is missing
        if attention_signals and active_layers >= 3:
            classification = "Verified environmental pressure"
        elif data_gaps:
            classification = "Insufficient coverage — field survey recommended"
        else:
            classification = "Baseline monitored"

        results.append(
            {
                "locality": ward_name,
                "tree_count": tree_count,
                "distinct_species": distinct_species,
                "avg_canopy_diameter_m": avg_canopy_m,
                "lst_celsius": lst_value,
                "air_quality_status": aq_info.get("status") or "Not yet connected",
                "lst_status": lst_info.get("status") or "Not yet connected",
                "green_space_access_status": access_info.get("status") or "Not yet connected",
                "data_coverage": f"{active_layers} of {total_layers} indicator layers active",
                "active_layers": active_layers,
                "total_layers": total_layers,
                "observation_date": obs_date,
                "classification": classification,
                "attention_signals": attention_signals,
                "data_gaps": data_gaps,
                "is_simulated": all(t.is_simulated for t in ward_trees) if ward_trees else (gp.is_simulated if gp else False),
                "greenpulse_assessment_id": str(gp.id) if gp else None,
            }
        )

    # Sort localities with fewest active layers / lowest tree count first so gaps & low canopy surface
    results.sort(key=lambda item: (item["tree_count"], item["active_layers"]))

    return {
        "localities": results,
        "methodology_note": "Localities are never classified as environmentally unhealthy based on missing datasets. Missing satellite thermal, air-quality, or park-access layers are flagged as coverage gaps.",
    }


@router.get("/activities")
def get_activity_timeline(
    locality: Optional[str] = None,
    date_range: str = "all",
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    start_dt, end_dt = _parse_date_range(date_range, None, None)

    q = db.query(AuditLog)
    if start_dt:
        q = q.filter(AuditLog.created_at >= start_dt)
    if end_dt:
        q = q.filter(AuditLog.created_at <= end_dt)

    if scope == "public":
        # Public only sees non-PII dataset & verification milestones
        q = q.filter(AuditLog.action.in_(["dataset_ingested", "work_order_verified"]))

    rows = q.order_by(AuditLog.created_at.desc()).limit(limit).all()

    # Load actor details only for full operational roles (Admin / Coordinator)
    actor_map: Dict[str, Dict[str, str]] = {}
    if scope == "full":
        actor_ids = {r.actor_user_id for r in rows if r.actor_user_id is not None}
        if actor_ids:
            users = db.query(User).filter(User.id.in_(actor_ids)).all()
            for u in users:
                actor_map[str(u.id)] = {"name": u.full_name, "role": u.role.value}

    events = []
    for r in rows:
        actor_info = actor_map.get(str(r.actor_user_id)) if r.actor_user_id else None
        sanitized_details = dict(r.details) if isinstance(r.details, dict) else {}
        events.append(
            {
                "id": str(r.id),
                "action": r.action,
                "entity_type": r.entity_type,
                "entity_id": r.entity_id,
                "details": sanitized_details,
                "actor_name": actor_info["name"] if actor_info else None,
                "actor_role": actor_info["role"] if actor_info else None,
                "created_at": r.created_at.isoformat(),
            }
        )

    return {
        "access_scope": scope,
        "staff_visibility": scope == "full",
        "events": events,
    }


@router.get("/map-preview")
def get_map_preview(
    locality: Optional[str] = None,
    include_simulated: bool = True,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    scope = _resolve_access_scope(current_user)
    loc = _clean_locality(locality)

    trees = _apply_tree_scope(db.query(Tree), loc, include_simulated).limit(500).all()

    tree_features = [
        {
            "type": "Feature",
            "id": str(t.id),
            "geometry": {"type": "Point", "coordinates": [t.longitude, t.latitude]},
            "properties": {
                "layer": "tree",
                "id": str(t.id),
                "external_tree_id": t.external_tree_id,
                "species_common": t.species_common,
                "species_scientific": t.species_scientific,
                "ward_name": t.ward_name,
                "locality": t.locality,
                "health_status": t.health_status,
                "provenance_type": t.provenance_type.value,
                "is_simulated": t.is_simulated,
            },
        }
        for t in trees
    ]

    report_features = []
    inspection_features = []

    if scope in ("full", "inspector"):
        rep_q = _apply_report_scope(db.query(CitizenReport), loc, include_simulated, None, None)
        for r in rep_q.order_by(CitizenReport.created_at.desc()).limit(200).all():
            report_features.append(
                {
                    "type": "Feature",
                    "id": str(r.id),
                    "geometry": {"type": "Point", "coordinates": [r.longitude, r.latitude]},
                    "properties": {
                        "layer": "report",
                        "id": str(r.id),
                        "reference_code": r.reference_code,
                        "category": r.category,
                        "status": r.status.value,
                        "priority": r.priority,
                        "ward_name": r.ward_name,
                    },
                }
            )

        insp_q = (
            db.query(FieldInspection)
            .join(Tree, FieldInspection.tree_id == Tree.id)
            .options(joinedload(FieldInspection.tree), joinedload(FieldInspection.risk_assessment))
        )
        if not include_simulated:
            insp_q = insp_q.filter(Tree.is_simulated.is_(False))
        if loc:
            insp_q = insp_q.filter(_tree_locality_clause(loc))
        for i in insp_q.order_by(FieldInspection.inspected_at.desc()).limit(200).all():
            if not i.tree:
                continue
            inspection_features.append(
                {
                    "type": "Feature",
                    "id": str(i.id),
                    "geometry": {"type": "Point", "coordinates": [i.tree.longitude, i.tree.latitude]},
                    "properties": {
                        "layer": "inspection",
                        "id": str(i.id),
                        "tree_id": str(i.tree_id),
                        "external_tree_id": i.tree.external_tree_id,
                        "ward_name": i.tree.ward_name,
                        "risk_tier": i.risk_assessment.risk_tier if i.risk_assessment else None,
                        "composite_risk_score": i.risk_assessment.composite_risk_score if i.risk_assessment else None,
                        "inspected_at": i.inspected_at.isoformat(),
                    },
                }
            )

    return {
        "access_scope": scope,
        "trees": {"type": "FeatureCollection", "features": tree_features},
        "reports": {"type": "FeatureCollection", "features": report_features},
        "inspections": {"type": "FeatureCollection", "features": inspection_features},
    }
