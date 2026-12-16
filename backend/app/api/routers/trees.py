import csv
import io
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse
from sqlalchemy import String, cast, func, inspect, or_
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user, get_current_user_optional
from app.core.database import get_db
from app.models import (
    AuditLog,
    CitizenReport,
    DataProvenanceType,
    DatasetRelease,
    FieldInspection,
    GreenPulseAssessment,
    RiskAssessment,
    Tree,
    TreeObservation,
    TreeSnapshot,
    User,
    UserRole,
    WorkOrder,
    WorkOrderStatus,
)
from app.schemas import (
    DatasetReleaseSummaryOut,
    PaginationOut,
    TreeCompareFieldOut,
    TreeCompareResponse,
    TreeDetailOut,
    TreeEnvironmentOut,
    TreeExplorerFiltersOut,
    TreeExplorerItemOut,
    TreeExplorerResponse,
    TreeGalleryItemOut,
    TreeGalleryResponse,
    TreeHistoryResponse,
    TreeInspectionItemOut,
    TreeInspectionsResponse,
    TreeObservationCreate,
    TreeObservationOut,
    TreeOut,
    TreeReportsResponse,
    TreeReportSummaryOut,
    TreeRiskRecordOut,
    TreeSnapshotOut,
    TreeTimelineEventOut,
    TreeWorkOrderItemOut,
    TreeWorkOrdersResponse,
)
from app.services.taxonomy import classify_species_origin

router = APIRouter(tags=["Trees & GIS Map"])


def _is_staff_operational(user: Optional[User]) -> bool:
    return bool(
        user
        and user.role
        in (UserRole.ADMIN, UserRole.COORDINATOR, UserRole.INSPECTOR)
    )


def _is_maintenance_or_staff(user: Optional[User]) -> bool:
    return bool(
        user
        and user.role
        in (
            UserRole.ADMIN,
            UserRole.COORDINATOR,
            UserRole.INSPECTOR,
            UserRole.MAINTENANCE,
        )
    )


def _is_inspection_viewer(user: Optional[User]) -> bool:
    return bool(
        user
        and user.role
        in (
            UserRole.ADMIN,
            UserRole.COORDINATOR,
            UserRole.INSPECTOR,
            UserRole.RESEARCHER,
        )
    )


def _has_table(db: Session, table_name: str) -> bool:
    return inspect(db.get_bind()).has_table(table_name)


def _safe_tree_snapshots(db: Session, tree_id: UUID) -> List[TreeSnapshot]:
    if not _has_table(db, "tree_snapshots"):
        return []
    return (
        db.query(TreeSnapshot)
        .options(joinedload(TreeSnapshot.dataset_release))
        .filter(TreeSnapshot.tree_id == tree_id)
        .order_by(TreeSnapshot.imported_at.asc())
        .all()
    )


def _safe_tree_observations(db: Session, tree_id: UUID) -> List[TreeObservation]:
    if not _has_table(db, "tree_observations"):
        return []
    return (
        db.query(TreeObservation)
        .filter(TreeObservation.tree_id == tree_id)
        .order_by(TreeObservation.observed_at.desc())
        .all()
    )


def _safe_latest_observations_map(
    db: Session, tree_ids: List[UUID]
) -> Dict[UUID, datetime]:
    if not tree_ids or not _has_table(db, "tree_observations"):
        return {}
    rows = (
        db.query(TreeObservation.tree_id, func.max(TreeObservation.observed_at))
        .filter(TreeObservation.tree_id.in_(tree_ids))
        .group_by(TreeObservation.tree_id)
        .all()
    )
    return {tid: dt for tid, dt in rows if dt is not None}


def _apply_tree_explorer_filters(
    db: Session,
    q: Optional[str] = None,
    ward_name: Optional[str] = None,
    locality: Optional[str] = None,
    species: Optional[str] = None,
    native_status: Optional[str] = None,
    health_status: Optional[str] = None,
    has_health: Optional[bool] = None,
    dataset_release_id: Optional[UUID] = None,
    include_simulated: bool = True,
    min_height_m: Optional[float] = None,
    max_height_m: Optional[float] = None,
    min_girth_cm: Optional[float] = None,
    max_girth_cm: Optional[float] = None,
    min_canopy_m: Optional[float] = None,
    max_canopy_m: Optional[float] = None,
    report_status: Optional[str] = None,
    inspection_status: Optional[str] = None,
    maintenance_status: Optional[str] = None,
    observed_after: Optional[str] = None,
    observed_before: Optional[str] = None,
):
    query = db.query(Tree).options(joinedload(Tree.dataset_release))

    if not include_simulated:
        query = query.filter(Tree.is_simulated.is_(False))

    if dataset_release_id:
        query = query.filter(Tree.dataset_release_id == dataset_release_id)

    if ward_name and ward_name.lower() != "all":
        query = query.filter(func.lower(func.trim(Tree.ward_name)) == ward_name.strip().lower())

    if locality and locality.lower() != "all":
        loc_val = locality.strip().lower()
        query = query.filter(
            or_(
                func.lower(func.trim(Tree.locality)) == loc_val,
                func.lower(func.trim(Tree.ward_name)) == loc_val,
            )
        )

    if species and species.lower() != "all":
        sp_term = f"%{species.strip()}%"
        query = query.filter(
            or_(
                Tree.species_common.ilike(sp_term),
                Tree.species_scientific.ilike(sp_term),
            )
        )

    if health_status and health_status.lower() != "all":
        if health_status.lower() == "not recorded":
            query = query.filter(
                or_(Tree.health_status.is_(None), func.trim(Tree.health_status) == "")
            )
        else:
            query = query.filter(
                func.lower(func.trim(Tree.health_status)) == health_status.strip().lower()
            )

    if has_health is True:
        inspected_subq = db.query(FieldInspection.tree_id).distinct()
        query = query.filter(
            or_(
                (Tree.health_status.isnot(None) & (func.trim(Tree.health_status) != "")),
                Tree.id.in_(inspected_subq),
            )
        )

    if min_height_m is not None:
        query = query.filter(Tree.height_m >= min_height_m)
    if max_height_m is not None:
        query = query.filter(Tree.height_m <= max_height_m)
    if min_girth_cm is not None:
        query = query.filter(Tree.girth_cm >= min_girth_cm)
    if max_girth_cm is not None:
        query = query.filter(Tree.girth_cm <= max_girth_cm)
    if min_canopy_m is not None:
        query = query.filter(Tree.canopy_diameter_m >= min_canopy_m)
    if max_canopy_m is not None:
        query = query.filter(Tree.canopy_diameter_m <= max_canopy_m)

    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Tree.external_tree_id.ilike(term),
                cast(Tree.id, String).ilike(term),
                Tree.species_common.ilike(term),
                Tree.species_scientific.ilike(term),
                Tree.ward_name.ilike(term),
                Tree.locality.ilike(term),
                Tree.road_or_park.ilike(term),
            )
        )

    if report_status and report_status.lower() != "all":
        if report_status.lower() == "has_reports":
            query = query.filter(Tree.id.in_(db.query(CitizenReport.tree_id).filter(CitizenReport.tree_id.isnot(None))))
        elif report_status.lower() == "no_reports":
            query = query.filter(~Tree.id.in_(db.query(CitizenReport.tree_id).filter(CitizenReport.tree_id.isnot(None))))
        else:
            query = query.filter(
                Tree.id.in_(
                    db.query(CitizenReport.tree_id).filter(
                        CitizenReport.tree_id.isnot(None),
                        CitizenReport.status == report_status.lower(),
                    )
                )
            )

    if inspection_status and inspection_status.lower() != "all":
        if inspection_status.lower() == "inspected":
            query = query.filter(Tree.id.in_(db.query(FieldInspection.tree_id)))
        elif inspection_status.lower() == "uninspected":
            query = query.filter(~Tree.id.in_(db.query(FieldInspection.tree_id)))
        elif inspection_status.lower() in ("critical", "high", "moderate", "low"):
            risk_tree_subq = (
                db.query(FieldInspection.tree_id)
                .join(RiskAssessment, RiskAssessment.inspection_id == FieldInspection.id)
                .filter(func.lower(RiskAssessment.risk_tier) == inspection_status.lower())
            )
            query = query.filter(Tree.id.in_(risk_tree_subq))

    if maintenance_status and maintenance_status.lower() != "all":
        if maintenance_status.lower() == "has_work_orders":
            query = query.filter(Tree.id.in_(db.query(WorkOrder.tree_id)))
        elif maintenance_status.lower() == "open":
            query = query.filter(
                Tree.id.in_(
                    db.query(WorkOrder.tree_id).filter(
                        WorkOrder.status.in_(
                            [WorkOrderStatus.OPEN, WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS]
                        )
                    )
                )
            )
        else:
            query = query.filter(
                Tree.id.in_(
                    db.query(WorkOrder.tree_id).filter(
                        WorkOrder.status == maintenance_status.lower()
                    )
                )
            )

    if observed_after:
        try:
            dt = datetime.fromisoformat(observed_after.replace("Z", "+00:00"))
            query = query.filter(Tree.updated_at >= dt)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid observed_after date") from exc

    if observed_before:
        try:
            dt = datetime.fromisoformat(observed_before.replace("Z", "+00:00"))
            query = query.filter(Tree.updated_at <= dt)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid observed_before date") from exc

    return query


def _enrich_explorer_items(db: Session, trees: List[Tree]) -> List[TreeExplorerItemOut]:
    if not trees:
        return []
    tree_ids = [t.id for t in trees]

    reports = (
        db.query(CitizenReport)
        .filter(CitizenReport.tree_id.in_(tree_ids))
        .order_by(CitizenReport.created_at.desc())
        .all()
    )
    rep_by_tree: Dict[UUID, List[CitizenReport]] = {}
    for r in reports:
        if r.tree_id:
            rep_by_tree.setdefault(r.tree_id, []).append(r)

    inspections = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.risk_assessment))
        .filter(FieldInspection.tree_id.in_(tree_ids))
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )
    insp_by_tree: Dict[UUID, List[FieldInspection]] = {}
    for i in inspections:
        insp_by_tree.setdefault(i.tree_id, []).append(i)

    work_orders = (
        db.query(WorkOrder)
        .filter(WorkOrder.tree_id.in_(tree_ids))
        .order_by(WorkOrder.created_at.desc())
        .all()
    )
    wo_by_tree: Dict[UUID, List[WorkOrder]] = {}
    for w in work_orders:
        wo_by_tree.setdefault(w.tree_id, []).append(w)

    obs_map = _safe_latest_observations_map(db, tree_ids)

    items: List[TreeExplorerItemOut] = []
    for t in trees:
        t_reps = rep_by_tree.get(t.id, [])
        t_insps = insp_by_tree.get(t.id, [])
        t_wos = wo_by_tree.get(t.id, [])

        latest_dates = [t.updated_at]
        if t.id in obs_map:
            latest_dates.append(obs_map[t.id])
        if t_insps:
            latest_dates.append(t_insps[0].inspected_at)

        items.append(
            TreeExplorerItemOut(
                id=t.id,
                dataset_release_id=t.dataset_release_id,
                dataset_name=t.dataset_release.name if t.dataset_release else None,
                dataset_version=t.dataset_release.version if t.dataset_release else None,
                external_tree_id=t.external_tree_id,
                species_scientific=t.species_scientific,
                species_common=t.species_common,
                native_status=classify_species_origin(t.species_scientific, t.species_common),
                ward_name=t.ward_name,
                locality=t.locality,
                road_or_park=t.road_or_park,
                latitude=t.latitude,
                longitude=t.longitude,
                height_m=t.height_m,
                girth_cm=t.girth_cm,
                canopy_diameter_m=t.canopy_diameter_m,
                health_status=t.health_status,
                provenance_type=t.provenance_type.value,
                is_simulated=t.is_simulated,
                last_observed_at=max(latest_dates) if latest_dates else None,
                report_count=len(t_reps),
                latest_report_status=t_reps[0].status.value if t_reps else None,
                inspection_count=len(t_insps),
                latest_risk_tier=(
                    t_insps[0].risk_assessment.risk_tier
                    if t_insps and t_insps[0].risk_assessment
                    else None
                ),
                work_order_count=len(t_wos),
                latest_maintenance_status=t_wos[0].status.value if t_wos else None,
            )
        )
    return items


@router.get("/trees", response_model=List[TreeOut])
def list_trees(
    response: Response,
    q: Optional[str] = None,
    ward_name: Optional[str] = None,
    locality: Optional[str] = None,
    species: Optional[str] = None,
    health_status: Optional[str] = None,
    has_health: Optional[bool] = None,
    dataset_release_id: Optional[UUID] = None,
    include_simulated: bool = True,
    sort_by: str = Query("created_at", pattern="^(created_at|external_tree_id|species_common|ward_name|height_m|girth_cm|health_status)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    query = _apply_tree_explorer_filters(
        db=db,
        q=q,
        ward_name=ward_name,
        locality=locality,
        species=species,
        health_status=health_status,
        has_health=has_health,
        dataset_release_id=dataset_release_id,
        include_simulated=include_simulated,
    )
    total = query.count()
    response.headers["X-Total-Count"] = str(total)

    sort_map = {
        "created_at": Tree.created_at,
        "external_tree_id": Tree.external_tree_id,
        "species_common": Tree.species_common,
        "ward_name": Tree.ward_name,
        "height_m": Tree.height_m,
        "girth_cm": Tree.girth_cm,
        "health_status": Tree.health_status,
    }
    col = sort_map[sort_by]
    query = query.order_by(col.asc() if sort_dir == "asc" else col.desc())
    return query.offset(offset).limit(limit).all()


@router.get("/trees/explorer", response_model=TreeExplorerResponse)
def explore_trees(
    q: Optional[str] = None,
    ward_name: Optional[str] = None,
    locality: Optional[str] = None,
    species: Optional[str] = None,
    native_status: Optional[str] = None,
    health_status: Optional[str] = None,
    has_health: Optional[bool] = None,
    dataset_release_id: Optional[UUID] = None,
    include_simulated: bool = True,
    min_height_m: Optional[float] = None,
    max_height_m: Optional[float] = None,
    min_girth_cm: Optional[float] = None,
    max_girth_cm: Optional[float] = None,
    min_canopy_m: Optional[float] = None,
    max_canopy_m: Optional[float] = None,
    report_status: Optional[str] = None,
    inspection_status: Optional[str] = None,
    maintenance_status: Optional[str] = None,
    observed_after: Optional[str] = None,
    observed_before: Optional[str] = None,
    sort_by: str = Query("created_at", pattern="^(created_at|external_tree_id|species_common|ward_name|height_m|girth_cm|health_status)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = _apply_tree_explorer_filters(
        db=db,
        q=q,
        ward_name=ward_name,
        locality=locality,
        species=species,
        native_status=native_status,
        health_status=health_status,
        has_health=has_health,
        dataset_release_id=dataset_release_id,
        include_simulated=include_simulated,
        min_height_m=min_height_m,
        max_height_m=max_height_m,
        min_girth_cm=min_girth_cm,
        max_girth_cm=max_girth_cm,
        min_canopy_m=min_canopy_m,
        max_canopy_m=max_canopy_m,
        report_status=report_status,
        inspection_status=inspection_status,
        maintenance_status=maintenance_status,
        observed_after=observed_after,
        observed_before=observed_before,
    )

    sort_map = {
        "created_at": Tree.created_at,
        "external_tree_id": Tree.external_tree_id,
        "species_common": Tree.species_common,
        "ward_name": Tree.ward_name,
        "height_m": Tree.height_m,
        "girth_cm": Tree.girth_cm,
        "health_status": Tree.health_status,
    }
    col = sort_map[sort_by]
    query = query.order_by(col.asc() if sort_dir == "asc" else col.desc())

    # Native status is derived via taxonomy service; filter cleanly when requested
    if native_status and native_status.lower() != "all":
        all_rows = query.all()
        matched = [
            t
            for t in all_rows
            if classify_species_origin(t.species_scientific, t.species_common).lower()
            == native_status.strip().lower()
        ]
        total_items = len(matched)
        total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
        page_rows = matched[(page - 1) * page_size : page * page_size]
    else:
        total_items = query.count()
        total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
        page_rows = query.offset((page - 1) * page_size).limit(page_size).all()

    # Available filter facets from real database rows
    all_scope_q = db.query(Tree)
    if not include_simulated:
        all_scope_q = all_scope_q.filter(Tree.is_simulated.is_(False))
    scope_trees = all_scope_q.all()

    wards = sorted({t.ward_name.strip() for t in scope_trees if t.ward_name and t.ward_name.strip()})
    localities = sorted({t.locality.strip() for t in scope_trees if t.locality and t.locality.strip()})
    species_vals = sorted(
        {
            (t.species_common or t.species_scientific).strip()
            for t in scope_trees
            if (t.species_common or t.species_scientific)
        }
    )
    health_vals = sorted(
        {
            (t.health_status.strip() if t.health_status and t.health_status.strip() else "Not recorded")
            for t in scope_trees
        }
    )
    native_vals = sorted(
        {classify_species_origin(t.species_scientific, t.species_common) for t in scope_trees}
    )

    releases_q = db.query(DatasetRelease).order_by(DatasetRelease.created_at.desc())
    if not include_simulated:
        releases_q = releases_q.filter(DatasetRelease.is_simulated.is_(False))
    releases = [
        DatasetReleaseSummaryOut(
            id=r.id,
            name=r.name,
            version=r.version,
            is_simulated=r.is_simulated,
            source_date=r.source_date,
        )
        for r in releases_q.all()
    ]

    has_crown_density_obs = False
    if _has_table(db, "tree_observations"):
        has_crown_density_obs = (
            db.query(TreeObservation.id).filter(TreeObservation.crown_density.isnot(None)).first()
            is not None
        )

    field_availability = {
        "has_height": any(t.height_m is not None for t in scope_trees),
        "has_girth": any(t.girth_cm is not None for t in scope_trees),
        "has_canopy": any(t.canopy_diameter_m is not None for t in scope_trees),
        "has_health_status": any(bool(t.health_status and t.health_status.strip()) for t in scope_trees),
        "has_crown_density": has_crown_density_obs,
        "has_inspections": db.query(FieldInspection.id).first() is not None,
        "has_reports": db.query(CitizenReport.id).filter(CitizenReport.tree_id.isnot(None)).first() is not None,
        "has_work_orders": db.query(WorkOrder.id).first() is not None,
    }

    return TreeExplorerResponse(
        items=_enrich_explorer_items(db, page_rows),
        pagination=PaginationOut(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
        available_filters=TreeExplorerFiltersOut(
            wards=wards,
            localities=localities,
            species=species_vals,
            health_statuses=health_vals,
            native_statuses=native_vals,
            dataset_releases=releases,
            field_availability=field_availability,
        ),
    )


@router.get("/trees/compare", response_model=TreeCompareResponse)
def compare_trees(
    ids: str = Query(..., description="Comma-separated list of up to 3 tree UUIDs"),
    db: Session = Depends(get_db),
):
    raw_ids = [part.strip() for part in ids.split(",") if part.strip()]
    if not raw_ids or len(raw_ids) > 3:
        raise HTTPException(status_code=400, detail="Select between 1 and 3 trees to compare")
    try:
        parsed_ids = [UUID(val) for val in raw_ids]
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid tree UUID in comparison list") from exc

    trees = (
        db.query(Tree)
        .options(joinedload(Tree.dataset_release))
        .filter(Tree.id.in_(parsed_ids))
        .all()
    )
    if not trees:
        raise HTTPException(status_code=404, detail="No matching trees found")

    enriched = _enrich_explorer_items(db, trees)
    by_id = {str(item.id): item for item in enriched}
    ordered = [by_id[str(uid)] for uid in parsed_ids if str(uid) in by_id]

    candidate_fields = [
        ("species", "Species", None, lambda t: t.species_common or t.species_scientific),
        ("native_status", "Origin Classification", None, lambda t: t.native_status),
        ("ward_name", "Ward", None, lambda t: t.ward_name),
        ("locality", "Locality", None, lambda t: t.locality),
        ("height_m", "Height", "m", lambda t: t.height_m),
        ("girth_cm", "Girth (GBH)", "cm", lambda t: t.girth_cm),
        ("canopy_diameter_m", "Crown Diameter", "m", lambda t: t.canopy_diameter_m),
        ("health_status", "Recorded Health", None, lambda t: t.health_status),
        ("last_observed_at", "Latest Observation", None, lambda t: t.last_observed_at.isoformat() if t.last_observed_at else None),
        ("inspection_count", "Field Inspections", "count", lambda t: t.inspection_count),
    ]

    comparable_fields: List[TreeCompareFieldOut] = []
    for key, label, unit, getter in candidate_fields:
        vals = {str(t.id): getter(t) for t in ordered}
        # Only include attributes populated for EVERY selected tree
        if all(v is not None and v != "" for v in vals.values()):
            comparable_fields.append(
                TreeCompareFieldOut(key=key, label=label, unit=unit, values=vals)
            )

    return TreeCompareResponse(trees=ordered, comparable_fields=comparable_fields)


@router.get("/trees/export")
def export_trees_csv(
    q: Optional[str] = None,
    ward_name: Optional[str] = None,
    locality: Optional[str] = None,
    species: Optional[str] = None,
    health_status: Optional[str] = None,
    dataset_release_id: Optional[UUID] = None,
    include_simulated: bool = True,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    trees = (
        _apply_tree_explorer_filters(
            db=db,
            q=q,
            ward_name=ward_name,
            locality=locality,
            species=species,
            health_status=health_status,
            dataset_release_id=dataset_release_id,
            include_simulated=include_simulated,
        )
        .order_by(Tree.created_at.desc())
        .limit(1000)
        .all()
    )

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "internal_uuid",
            "external_tree_id",
            "species_common",
            "species_scientific",
            "native_status",
            "ward_name",
            "locality",
            "latitude",
            "longitude",
            "height_m",
            "girth_cm",
            "canopy_diameter_m",
            "health_status",
            "provenance_type",
            "dataset_version",
        ]
    )
    for t in trees:
        writer.writerow(
            [
                str(t.id),
                t.external_tree_id or "",
                t.species_common or "",
                t.species_scientific or "",
                classify_species_origin(t.species_scientific, t.species_common),
                t.ward_name or "",
                t.locality or "",
                t.latitude,
                t.longitude,
                t.height_m if t.height_m is not None else "",
                t.girth_cm if t.girth_cm is not None else "",
                t.canopy_diameter_m if t.canopy_diameter_m is not None else "",
                t.health_status or "Not recorded",
                t.provenance_type.value,
                t.dataset_release.version if t.dataset_release else "",
            ]
        )

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="canopyguard-trees-export.csv"'},
    )


@router.get("/trees/{tree_id}", response_model=TreeDetailOut)
def get_tree(tree_id: UUID, db: Session = Depends(get_db)):
    tree = (
        db.query(Tree)
        .options(joinedload(Tree.dataset_release))
        .filter(Tree.id == tree_id)
        .first()
    )
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    snapshots = _safe_tree_snapshots(db, tree.id)
    observations = _safe_tree_observations(db, tree.id)
    reports_cnt = db.query(func.count(CitizenReport.id)).filter(CitizenReport.tree_id == tree.id).scalar() or 0
    insp_cnt = db.query(func.count(FieldInspection.id)).filter(FieldInspection.tree_id == tree.id).scalar() or 0
    wo_cnt = db.query(func.count(WorkOrder.id)).filter(WorkOrder.tree_id == tree.id).scalar() or 0

    release = tree.dataset_release
    verification_status = (
        "Simulated demo seed"
        if tree.is_simulated
        else ("Verified field inspection" if insp_cnt > 0 else "Source census record")
    )

    return TreeDetailOut(
        id=tree.id,
        dataset_release_id=tree.dataset_release_id,
        external_tree_id=tree.external_tree_id,
        species_scientific=tree.species_scientific,
        species_common=tree.species_common,
        ward_name=tree.ward_name,
        locality=tree.locality,
        road_or_park=tree.road_or_park,
        latitude=tree.latitude,
        longitude=tree.longitude,
        height_m=tree.height_m,
        girth_cm=tree.girth_cm,
        canopy_diameter_m=tree.canopy_diameter_m,
        health_status=tree.health_status,
        provenance_type=tree.provenance_type.value,
        is_simulated=tree.is_simulated,
        native_status=classify_species_origin(tree.species_scientific, tree.species_common),
        dataset_name=release.name if release else None,
        dataset_version=release.version if release else None,
        source_authority=release.source_authority if release else None,
        source_date=release.source_date if release else None,
        snapshot_imported_at=snapshots[-1].imported_at if snapshots else tree.created_at,
        verification_status=verification_status,
        raw_attributes=tree.raw_attributes,
        summary_counts={
            "snapshots": len(snapshots),
            "observations": len(observations),
            "reports": reports_cnt,
            "inspections": insp_cnt,
            "work_orders": wo_cnt,
        },
    )


@router.get("/trees/{tree_id}/observations", response_model=List[TreeObservationOut])
def get_tree_observations(tree_id: UUID, db: Session = Depends(get_db)):
    tree = db.query(Tree.id).filter(Tree.id == tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")
    rows = _safe_tree_observations(db, tree_id)
    return [
        TreeObservationOut(
            id=o.id,
            tree_id=o.tree_id,
            observer_role=o.observer_role,
            source_type=o.source_type.value,
            observed_at=o.observed_at,
            height_m=o.height_m,
            girth_cm=o.girth_cm,
            canopy_diameter_m=o.canopy_diameter_m,
            crown_density=o.crown_density,
            health_status=o.health_status,
            visible_injuries=o.visible_injuries,
            notes=o.notes,
            evidence_urls=o.evidence_urls,
            verification_status=o.verification_status,
            created_at=o.created_at,
        )
        for o in rows
    ]


@router.post(
    "/trees/{tree_id}/observations",
    response_model=TreeObservationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_tree_observation(
    tree_id: UUID,
    payload: TreeObservationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tree = db.query(Tree).filter(Tree.id == tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    if not any(
        [
            payload.height_m is not None,
            payload.girth_cm is not None,
            payload.canopy_diameter_m is not None,
            payload.crown_density,
            payload.health_status,
            payload.visible_injuries,
            payload.notes,
        ]
    ):
        raise HTTPException(
            status_code=400,
            detail="Provide at least one measured attribute, condition, or observation note",
        )

    is_field_team = current_user.role in (
        UserRole.INSPECTOR,
        UserRole.COORDINATOR,
        UserRole.ADMIN,
        UserRole.MAINTENANCE,
        UserRole.RESEARCHER,
    )
    source_type = (
        DataProvenanceType.FIELD_OBSERVED
        if is_field_team
        else DataProvenanceType.CITIZEN_SUBMITTED
    )
    verification_status = "verified" if is_field_team else "pending"

    obs = TreeObservation(
        tree_id=tree_id,
        observer_user_id=current_user.id,
        observer_role=current_user.role.value,
        source_type=source_type,
        observed_at=payload.observed_at or datetime.now(timezone.utc),
        height_m=payload.height_m,
        girth_cm=payload.girth_cm,
        canopy_diameter_m=payload.canopy_diameter_m,
        crown_density=payload.crown_density,
        health_status=payload.health_status,
        visible_injuries=payload.visible_injuries,
        notes=payload.notes,
        evidence_urls=payload.evidence_urls,
        verification_status=verification_status,
    )
    db.add(obs)
    db.flush()
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="tree_observation_recorded",
            entity_type="tree_observation",
            entity_id=str(obs.id),
            details={"tree_id": str(tree_id), "source_type": source_type.value},
        )
    )
    db.commit()
    db.refresh(obs)

    return TreeObservationOut(
        id=obs.id,
        tree_id=obs.tree_id,
        observer_role=obs.observer_role,
        source_type=obs.source_type.value,
        observed_at=obs.observed_at,
        height_m=obs.height_m,
        girth_cm=obs.girth_cm,
        canopy_diameter_m=obs.canopy_diameter_m,
        crown_density=obs.crown_density,
        health_status=obs.health_status,
        visible_injuries=obs.visible_injuries,
        notes=obs.notes,
        evidence_urls=obs.evidence_urls,
        verification_status=obs.verification_status,
        created_at=obs.created_at,
    )


@router.get("/trees/{tree_id}/reports", response_model=TreeReportsResponse)
def get_tree_reports(
    tree_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    if not db.query(Tree.id).filter(Tree.id == tree_id).first():
        raise HTTPException(status_code=404, detail="Tree not found")

    reports = (
        db.query(CitizenReport)
        .filter(CitizenReport.tree_id == tree_id)
        .order_by(CitizenReport.created_at.desc())
        .all()
    )
    is_staff = _is_staff_operational(current_user)

    items = []
    for r in reports:
        is_owner = bool(current_user and r.reporter_user_id == current_user.id)
        can_see_private = is_staff or is_owner
        items.append(
            TreeReportSummaryOut(
                id=r.id,
                reference_code=r.reference_code,
                category=r.category,
                status=r.status.value,
                priority=r.priority,
                created_at=r.created_at,
                has_evidence=bool(r.evidence_urls and len(r.evidence_urls) > 0),
                description=r.description if can_see_private else None,
                evidence_urls=r.evidence_urls if can_see_private else None,
            )
        )

    return TreeReportsResponse(
        restricted_private_details=not is_staff,
        total_count=len(items),
        items=items,
    )


@router.get("/trees/{tree_id}/inspections", response_model=TreeInspectionsResponse)
def get_tree_inspections(
    tree_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    if not db.query(Tree.id).filter(Tree.id == tree_id).first():
        raise HTTPException(status_code=404, detail="Tree not found")

    rows = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.risk_assessment))
        .filter(FieldInspection.tree_id == tree_id)
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )

    if not _is_inspection_viewer(current_user):
        return TreeInspectionsResponse(
            restricted=True,
            restriction_reason="Detailed arboricultural inspection and structural risk records require Inspector, Coordinator, Researcher, or Admin permissions.",
            total_count=len(rows),
            items=[],
        )

    user_ids = {i.inspector_id for i in rows}
    for i in rows:
        if i.risk_assessment:
            user_ids.add(i.risk_assessment.assessor_id)
    users = {u.id: u for u in db.query(User).filter(User.id.in_(user_ids)).all()} if user_ids else {}
    show_names = _is_staff_operational(current_user)

    items: List[TreeInspectionItemOut] = []
    for i in rows:
        insp_user = users.get(i.inspector_id)
        ra = i.risk_assessment
        ra_out = None
        if ra:
            assessor = users.get(ra.assessor_id)
            ra_out = TreeRiskRecordOut(
                id=ra.id,
                failure_likelihood_score=ra.failure_likelihood_score,
                impact_severity_score=ra.impact_severity_score,
                target_rating_score=ra.target_rating_score,
                composite_risk_score=ra.composite_risk_score,
                risk_tier=ra.risk_tier,
                recommended_action=ra.recommended_action,
                methodology_version=ra.methodology_version,
                factor_breakdown=ra.factor_breakdown,
                assessor_name=assessor.full_name if (assessor and show_names) else None,
                assessor_role=assessor.role.value if assessor else None,
                created_at=ra.created_at,
            )

        items.append(
            TreeInspectionItemOut(
                id=i.id,
                report_id=i.report_id,
                inspector_role=insp_user.role.value if insp_user else "inspector",
                inspector_name=insp_user.full_name if (insp_user and show_names) else None,
                trunk_condition=i.trunk_condition,
                root_zone_condition=i.root_zone_condition,
                canopy_dieback_pct=i.canopy_dieback_pct,
                lean_angle_deg=i.lean_angle_deg,
                pest_or_disease_signs=i.pest_or_disease_signs,
                target_occupancy=i.target_occupancy,
                inspection_notes=i.inspection_notes,
                inspected_at=i.inspected_at,
                risk_assessment=ra_out,
            )
        )

    return TreeInspectionsResponse(
        restricted=False,
        total_count=len(items),
        items=items,
    )


@router.get("/trees/{tree_id}/work-orders", response_model=TreeWorkOrdersResponse)
def get_tree_work_orders(
    tree_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    if not db.query(Tree.id).filter(Tree.id == tree_id).first():
        raise HTTPException(status_code=404, detail="Tree not found")

    rows = (
        db.query(WorkOrder)
        .filter(WorkOrder.tree_id == tree_id)
        .order_by(WorkOrder.created_at.desc())
        .all()
    )
    can_view_details = _is_maintenance_or_staff(current_user)

    items = [
        TreeWorkOrderItemOut(
            id=w.id,
            report_id=w.report_id if can_view_details else None,
            risk_assessment_id=w.risk_assessment_id if can_view_details else None,
            title=w.title,
            action_type=w.action_type,
            status=w.status.value,
            instructions=w.instructions if can_view_details else None,
            completion_notes=w.completion_notes if can_view_details else None,
            completion_evidence_urls=w.completion_evidence_urls if can_view_details else None,
            verified_at=w.verified_at,
            created_at=w.created_at,
        )
        for w in rows
    ]

    return TreeWorkOrdersResponse(
        restricted_details=not can_view_details,
        total_count=len(items),
        items=items,
    )


@router.get("/trees/{tree_id}/environment", response_model=TreeEnvironmentOut)
def get_tree_environment(tree_id: UUID, db: Session = Depends(get_db)):
    tree = db.query(Tree).filter(Tree.id == tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    loc_label = tree.ward_name or tree.locality or "Bengaluru"
    gp = (
        db.query(GreenPulseAssessment)
        .filter(
            or_(
                func.lower(func.trim(GreenPulseAssessment.locality_name)) == loc_label.lower(),
                GreenPulseAssessment.locality_name.ilike(f"%{loc_label}%"),
            )
        )
        .order_by(GreenPulseAssessment.created_at.desc())
        .first()
    )

    indicators = gp.indicators if gp else {}
    data_gaps = list(gp.data_gaps) if gp and gp.data_gaps else [
        "Sentinel-2 NDVI / canopy-cover raster layer not yet linked to this ward.",
        "Landsat Land Surface Temperature (LST) layer not yet connected.",
        "Ward-level CPCB/KSPCB air-quality station series not yet connected.",
        "Park/green-space network accessibility layer pending.",
    ]

    return TreeEnvironmentOut(
        locality=tree.locality or loc_label,
        ward_name=tree.ward_name,
        greenpulse_assessment_id=gp.id if gp else None,
        observed_at=gp.created_at if gp else None,
        canopy_and_vegetation_context=indicators.get(
            "observed_tree_count",
            {"status": "Ward-level GreenPulse assessment not yet run for this locality"},
        ),
        thermal_context=indicators.get(
            "land_surface_temp",
            {"value": None, "status": "Not yet connected — requires Landsat/Sentinel thermal layer"},
        ),
        air_quality_context=indicators.get(
            "air_quality_context",
            {"value": None, "status": "Not yet connected — requires CPCB/KSPCB station feed"},
        ),
        green_space_access_context=indicators.get(
            "green_space_access",
            {"value": None, "status": "Not yet connected — requires validated park boundaries"},
        ),
        road_proximity_context={
            "road_or_park": tree.road_or_park or "Not recorded in source census",
            "status": "From source census attributes" if tree.road_or_park else "Not recorded",
        },
        data_gaps=data_gaps,
        limitation_notice="Neighbourhood-scale satellite indices, thermal layers, and station feeds describe locality context only and are NOT direct measurements of this individual tree's biological health or structural safety.",
    )


@router.get("/trees/{tree_id}/gallery", response_model=TreeGalleryResponse)
def get_tree_gallery(
    tree_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    tree = db.query(Tree).filter(Tree.id == tree_id).first()
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    items: List[TreeGalleryItemOut] = []
    is_staff = _is_staff_operational(current_user)

    # 1. Verified observations linked directly to this tree
    for obs in _safe_tree_observations(db, tree_id):
        if obs.evidence_urls and (obs.verification_status == "verified" or is_staff):
            for url in obs.evidence_urls:
                items.append(
                    TreeGalleryItemOut(
                        url=str(url),
                        source_type=obs.source_type.value,
                        uploader_role=obs.observer_role or "contributor",
                        evidence_type="Field observation photo",
                        verification_status=obs.verification_status,
                        uploaded_at=obs.observed_at,
                        caption=obs.notes,
                    )
                )

    # 2. Citizen report evidence linked directly to this tree (only where privacy permits)
    reports = (
        db.query(CitizenReport)
        .filter(CitizenReport.tree_id == tree_id)
        .order_by(CitizenReport.created_at.desc())
        .all()
    )
    for r in reports:
        is_owner = bool(current_user and r.reporter_user_id == current_user.id)
        if r.evidence_urls and (is_staff or is_owner):
            for url in r.evidence_urls:
                items.append(
                    TreeGalleryItemOut(
                        url=str(url),
                        source_type=DataProvenanceType.CITIZEN_SUBMITTED.value,
                        uploader_role="citizen",
                        evidence_type=f"Citizen report ({r.reference_code})",
                        verification_status=r.status.value,
                        uploaded_at=r.created_at,
                        caption=r.category.replaceAll("_", " ") if hasattr(r.category, "replaceAll") else r.category.replace("_", " "),
                    )
                )

    # 3. Verified maintenance completion evidence
    work_orders = (
        db.query(WorkOrder)
        .filter(WorkOrder.tree_id == tree_id)
        .order_by(WorkOrder.created_at.desc())
        .all()
    )
    for w in work_orders:
        if w.completion_evidence_urls and (w.status == WorkOrderStatus.VERIFIED or _is_maintenance_or_staff(current_user)):
            for url in w.completion_evidence_urls:
                items.append(
                    TreeGalleryItemOut(
                        url=str(url),
                        source_type=DataProvenanceType.FIELD_OBSERVED.value,
                        uploader_role="maintenance",
                        evidence_type=f"Maintenance completion ({w.action_type.replace('_', ' ')})",
                        verification_status=w.status.value,
                        uploaded_at=w.verified_at or w.updated_at,
                        caption=w.title,
                    )
                )

    return TreeGalleryResponse(items=items)


@router.get("/trees/{tree_id}/history", response_model=TreeHistoryResponse)
def get_tree_history(
    tree_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    tree = (
        db.query(Tree)
        .options(joinedload(Tree.dataset_release))
        .filter(Tree.id == tree_id)
        .first()
    )
    if not tree:
        raise HTTPException(status_code=404, detail="Tree not found")

    snapshots_orm = _safe_tree_snapshots(db, tree_id)
    observations_orm = _safe_tree_observations(db, tree_id)
    reports = (
        db.query(CitizenReport)
        .filter(CitizenReport.tree_id == tree_id)
        .order_by(CitizenReport.created_at.desc())
        .all()
    )
    inspections = (
        db.query(FieldInspection)
        .options(joinedload(FieldInspection.risk_assessment))
        .filter(FieldInspection.tree_id == tree_id)
        .order_by(FieldInspection.inspected_at.desc())
        .all()
    )
    work_orders = (
        db.query(WorkOrder)
        .filter(WorkOrder.tree_id == tree_id)
        .order_by(WorkOrder.created_at.desc())
        .all()
    )

    can_view_inspections = _is_inspection_viewer(current_user)
    can_view_wo_details = _is_maintenance_or_staff(current_user)

    snapshot_outs: List[TreeSnapshotOut] = []
    if snapshots_orm:
        for s in snapshots_orm:
            snapshot_outs.append(
                TreeSnapshotOut(
                    id=s.id,
                    dataset_release_id=s.dataset_release_id,
                    dataset_name=s.dataset_release.name if s.dataset_release else None,
                    dataset_version=s.dataset_release.version if s.dataset_release else None,
                    source_feature_id=s.source_feature_id,
                    parsed_attributes=s.parsed_attributes,
                    raw_attributes=s.raw_attributes,
                    imported_at=s.imported_at,
                )
            )
    else:
        # Synthesize immutable view of original census fields if snapshot table wasn't migrated yet
        snapshot_outs.append(
            TreeSnapshotOut(
                id=tree.id,
                dataset_release_id=tree.dataset_release_id,
                dataset_name=tree.dataset_release.name if tree.dataset_release else None,
                dataset_version=tree.dataset_release.version if tree.dataset_release else None,
                source_feature_id=tree.external_tree_id,
                parsed_attributes={
                    "species_scientific": tree.species_scientific,
                    "species_common": tree.species_common,
                    "ward_name": tree.ward_name,
                    "locality": tree.locality,
                    "height_m": tree.height_m,
                    "girth_cm": tree.girth_cm,
                    "canopy_diameter_m": tree.canopy_diameter_m,
                    "health_status": tree.health_status,
                },
                raw_attributes=tree.raw_attributes,
                imported_at=tree.created_at,
            )
        )

    events: List[TreeTimelineEventOut] = []
    for snap in snapshot_outs:
        events.append(
            TreeTimelineEventOut(
                event_id=f"snap-{snap.id}",
                event_type="census_snapshot",
                title=f"Dataset Snapshot ({snap.dataset_version or 'Import'})",
                summary=f"Recorded from {snap.dataset_name or 'Tree Census'}",
                source_type=tree.provenance_type.value,
                timestamp=snap.imported_at,
                reference_id=snap.source_feature_id,
            )
        )

    for obs in observations_orm:
        summary_parts = []
        if obs.health_status:
            summary_parts.append(f"Health: {obs.health_status}")
        if obs.height_m is not None:
            summary_parts.append(f"Height: {obs.height_m} m")
        if obs.girth_cm is not None:
            summary_parts.append(f"Girth: {obs.girth_cm} cm")
        if obs.notes:
            summary_parts.append(obs.notes[:120])
        events.append(
            TreeTimelineEventOut(
                event_id=f"obs-{obs.id}",
                event_type="observation",
                title=f"Tree Observation ({obs.verification_status})",
                summary=" · ".join(summary_parts) or "Observation logged",
                source_type=obs.source_type.value,
                timestamp=obs.observed_at,
                reference_id=str(obs.id),
            )
        )

    for r in reports:
        events.append(
            TreeTimelineEventOut(
                event_id=f"rep-{r.id}",
                event_type="citizen_report",
                title=f"Citizen Report {r.reference_code}",
                summary=f"{r.category.replace('_', ' ')} · Status: {r.status.value}",
                source_type=DataProvenanceType.CITIZEN_SUBMITTED.value,
                timestamp=r.created_at,
                reference_id=r.reference_code,
                link=f"/track/{r.reference_code}",
            )
        )

    if can_view_inspections:
        for i in inspections:
            events.append(
                TreeTimelineEventOut(
                    event_id=f"insp-{i.id}",
                    event_type="field_inspection",
                    title="Field Inspection Recorded",
                    summary=f"Trunk: {i.trunk_condition.replace('_', ' ')} · Root: {i.root_zone_condition.replace('_', ' ')}",
                    source_type=DataProvenanceType.FIELD_OBSERVED.value,
                    timestamp=i.inspected_at,
                    reference_id=str(i.id),
                    link=f"/app/inspections/{i.id}",
                )
            )
            if i.risk_assessment:
                ra = i.risk_assessment
                events.append(
                    TreeTimelineEventOut(
                        event_id=f"risk-{ra.id}",
                        event_type="risk_assessment",
                        title=f"Risk Assessment ({ra.risk_tier.upper()})",
                        summary=f"Score {ra.composite_risk_score} · {ra.methodology_version}",
                        source_type=DataProvenanceType.DERIVED.value,
                        timestamp=ra.created_at,
                        reference_id=str(ra.id),
                        link=f"/app/risk/{i.id}",
                    )
                )

    for w in work_orders:
        events.append(
            TreeTimelineEventOut(
                event_id=f"wo-{w.id}",
                event_type="work_order",
                title=f"Work Order: {w.title}",
                summary=f"{w.action_type.replace('_', ' ')} · Status: {w.status.value}",
                source_type=DataProvenanceType.FIELD_OBSERVED.value,
                timestamp=w.created_at,
                reference_id=str(w.id),
                link=f"/app/work-orders/{w.id}" if can_view_wo_details else None,
            )
        )
        if w.verified_at:
            events.append(
                TreeTimelineEventOut(
                    event_id=f"ver-{w.id}",
                    event_type="verification",
                    title=f"Intervention {w.status.value.title()}",
                    summary=w.title,
                    source_type=DataProvenanceType.FIELD_OBSERVED.value,
                    timestamp=w.verified_at,
                    reference_id=str(w.id),
                    link=f"/app/work-orders/{w.id}" if can_view_wo_details else None,
                )
            )

    events.sort(key=lambda e: e.timestamp, reverse=True)

    return TreeHistoryResponse(
        tree_id=tree.id,
        snapshots=snapshot_outs,
        events=events,
        reports=[
            {
                "id": str(r.id),
                "reference_code": r.reference_code,
                "category": r.category,
                "status": r.status.value,
                "created_at": r.created_at.isoformat(),
            }
            for r in reports
        ],
        inspections=[
            {
                "id": str(i.id),
                "trunk_condition": i.trunk_condition,
                "risk_tier": i.risk_assessment.risk_tier if i.risk_assessment else None,
                "inspected_at": i.inspected_at.isoformat(),
            }
            for i in inspections
        ]
        if can_view_inspections
        else [],
        work_orders=[
            {
                "id": str(w.id),
                "title": w.title,
                "status": w.status.value,
                "created_at": w.created_at.isoformat(),
            }
            for w in work_orders
        ],
    )


@router.get("/map/trees")
def get_map_trees_geojson(
    min_lat: float = Query(12.70, ge=12.5, le=13.5),
    max_lat: float = Query(13.25, ge=12.5, le=13.5),
    min_lng: float = Query(77.30, ge=77.0, le=78.0),
    max_lng: float = Query(77.90, ge=77.0, le=78.0),
    ward_name: Optional[str] = None,
    include_simulated: bool = True,
    limit: int = Query(500, ge=1, le=2000),
    db: Session = Depends(get_db),
):
    q = db.query(Tree).options(joinedload(Tree.dataset_release)).filter(
        Tree.latitude >= min_lat,
        Tree.latitude <= max_lat,
        Tree.longitude >= min_lng,
        Tree.longitude <= max_lng,
    )
    if ward_name:
        q = q.filter(Tree.ward_name.ilike(f"%{ward_name}%"))
    if not include_simulated:
        q = q.filter(Tree.is_simulated.is_(False))
    trees = q.limit(limit).all()

    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "id": str(t.id),
                "geometry": {"type": "Point", "coordinates": [t.longitude, t.latitude]},
                "properties": {
                    "id": str(t.id),
                    "external_tree_id": t.external_tree_id,
                    "species_common": t.species_common,
                    "species_scientific": t.species_scientific,
                    "ward_name": t.ward_name,
                    "locality": t.locality,
                    "height_m": t.height_m,
                    "girth_cm": t.girth_cm,
                    "canopy_diameter_m": t.canopy_diameter_m,
                    "health_status": t.health_status,
                    "provenance_type": t.provenance_type.value,
                    "dataset_name": t.dataset_release.name if t.dataset_release else None,
                    "dataset_version": t.dataset_release.version if t.dataset_release else None,
                    "is_simulated": t.is_simulated,
                },
            }
            for t in trees
        ],
    }
