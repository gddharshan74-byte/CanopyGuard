import hashlib
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, inspect, or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional, require_roles
from app.core.database import SessionLocal, get_db
from app.models import (
    AirQualityObservation,
    AirQualityStation,
    AuditLog,
    ClimateRainfallRecord,
    DataProvenanceType,
    DatasetRelease,
    EnvironmentalAnalysisRecord,
    ThermalScene,
    Tree,
    User,
    UserRole,
    VegetationScene,
)
from app.schemas import (
    AirQualityIngestPayload,
    ClimateRainfallIngestPayload,
    EnvironmentalAnalysisCreatePayload,
    EnvironmentalReportRequest,
    ThermalSceneCreatePayload,
    VegetationProcessPayload,
)
from app.services.cases import haversine_meters
from app.services.environment import (
    compute_evi,
    compute_ndvi,
    detect_environmental_hotspots,
    export_analysis_csv,
    get_locality_environmental_summary,
)

router = APIRouter(prefix="/environment", tags=["Environmental Stress Laboratory"])


def _has_table(db: Session, name: str) -> bool:
    return inspect(db.get_bind()).has_table(name)


def _complete_vegetation_job(scene_id: UUID, red_vals: List[float], nir_vals: List[float], blue_vals: Optional[List[float]]) -> None:
    db = SessionLocal()
    try:
        scene = db.query(VegetationScene).filter(VegetationScene.id == scene_id).first()
        if not scene:
            return
        ndvi_vals: List[float] = []
        evi_vals: List[float] = []
        for idx, (r, n) in enumerate(zip(red_vals, nir_vals)):
            v = compute_ndvi(n, r)
            if v is not None:
                ndvi_vals.append(v)
            if blue_vals and idx < len(blue_vals):
                e = compute_evi(n, r, blue_vals[idx])
                if e is not None:
                    evi_vals.append(e)
        buckets = [
            {"range": "<0.0 (Water/Built)", "count": sum(1 for v in ndvi_vals if v < 0.0)},
            {"range": "0.0-0.2 (Bare/Sparse)", "count": sum(1 for v in ndvi_vals if 0.0 <= v < 0.2)},
            {"range": "0.2-0.4 (Moderate)", "count": sum(1 for v in ndvi_vals if 0.2 <= v < 0.4)},
            {"range": ">=0.4 (Dense Veg)", "count": sum(1 for v in ndvi_vals if v >= 0.4)},
        ]
        scene.mean_ndvi = round(sum(ndvi_vals) / len(ndvi_vals), 4) if ndvi_vals else None
        scene.min_ndvi = min(ndvi_vals) if ndvi_vals else None
        scene.max_ndvi = max(ndvi_vals) if ndvi_vals else None
        scene.mean_evi = round(sum(evi_vals) / len(evi_vals), 4) if evi_vals else None
        scene.pixel_count = len(ndvi_vals)
        scene.distribution_buckets = buckets
        scene.processing_status = "completed"
        db.commit()
    except Exception:
        scene = db.query(VegetationScene).filter(VegetationScene.id == scene_id).first()
        if scene:
            scene.processing_status = "failed"
            db.commit()
    finally:
        db.close()


@router.get("/overview")
def get_environment_overview(
    locality: Optional[str] = None,
    date_range: str = Query("all", pattern="^(all|7d|30d|90d|1y|5y)$"),
    cloud_max_pct: float = Query(30.0, ge=0.0, le=100.0),
    db: Session = Depends(get_db),
    _: Optional[User] = Depends(get_current_user_optional),
):
    summary = get_locality_environmental_summary(
        db, locality=locality, date_range=date_range, cloud_max_pct=cloud_max_pct
    )
    wards = sorted(
        {
            w[0].strip()
            for w in db.query(Tree.ward_name).filter(Tree.ward_name.isnot(None)).distinct().all()
            if w[0] and w[0].strip()
        }
    )
    return {
        **summary,
        "available_localities": wards,
        "scientific_disclaimers": {
            "air_quality": "Station observations measure ambient pollutants at the fixed station coordinate and are not street-level interpolations.",
            "thermal": "Satellite Land Surface Temperature (LST) measures radiative surface skin temperature, NOT pedestrian-level air temperature.",
            "vegetation": "Sentinel-2 10m NDVI aggregates mixed urban surfaces and is NOT an individual tree health diagnosis.",
            "climate": "Reanalysis grids (e.g., ERA5-Land) and ward rain gauges represent spatial averages rather than micro-street weather.",
        },
    }


@router.get("/air-quality/stations")
def list_air_quality_stations(
    locality: Optional[str] = None,
    db: Session = Depends(get_db),
):
    if not _has_table(db, "air_quality_stations"):
        return {"stations": [], "geojson": {"type": "FeatureCollection", "features": []}}

    centroid_q = db.query(func.avg(Tree.latitude), func.avg(Tree.longitude))
    if locality and locality.lower() != "all":
        loc_l = locality.strip().lower()
        centroid_q = centroid_q.filter(
            or_(func.lower(func.trim(Tree.ward_name)) == loc_l, func.lower(func.trim(Tree.locality)) == loc_l)
        )
    c_row = centroid_q.first()
    c_lat = float(c_row[0]) if c_row and c_row[0] is not None else 12.9716
    c_lng = float(c_row[1]) if c_row and c_row[1] is not None else 77.5946

    stations = db.query(AirQualityStation).order_by(AirQualityStation.name.asc()).all()
    items = []
    features = []
    for st in stations:
        latest = (
            db.query(AirQualityObservation)
            .filter(AirQualityObservation.station_id == st.id)
            .order_by(AirQualityObservation.observed_at.desc())
            .first()
        )
        dist_km = round(haversine_meters(c_lat, c_lng, st.latitude, st.longitude) / 1000.0, 2)
        items.append(
            {
                "id": str(st.id),
                "station_code": st.station_code,
                "name": st.name,
                "agency": st.agency,
                "locality": st.locality,
                "ward_name": st.ward_name,
                "latitude": st.latitude,
                "longitude": st.longitude,
                "operating_status": st.operating_status,
                "distance_km": dist_km,
                "latest_observed_at": latest.observed_at.isoformat() if latest else None,
                "latest_pm25": latest.pm25 if latest else None,
                "latest_pm10": latest.pm10 if latest else None,
            }
        )
        features.append(
            {
                "type": "Feature",
                "id": str(st.id),
                "geometry": {"type": "Point", "coordinates": [st.longitude, st.latitude]},
                "properties": {
                    "id": str(st.id),
                    "station_code": st.station_code,
                    "name": st.name,
                    "agency": st.agency,
                    "operating_status": st.operating_status,
                    "latest_pm25": latest.pm25 if latest else None,
                    "distance_km": dist_km,
                },
            }
        )

    items.sort(key=lambda x: x["distance_km"])
    return {"stations": items, "geojson": {"type": "FeatureCollection", "features": features}}


@router.get("/air-quality/observations")
def list_air_quality_observations(
    station_id: Optional[UUID] = None,
    date_range: str = Query("all", pattern="^(all|7d|30d|90d|1y|5y)$"),
    limit: int = Query(120, ge=1, le=500),
    db: Session = Depends(get_db),
):
    if not _has_table(db, "air_quality_observations"):
        return {"observations": [], "missing_intervals": [], "observation_count": 0}

    q = db.query(AirQualityObservation)
    if station_id:
        q = q.filter(AirQualityObservation.station_id == station_id)
    if date_range != "all":
        days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365, "5y": 1825}[date_range]
        q = q.filter(AirQualityObservation.observed_at >= datetime.now(timezone.utc) - timedelta(days=days))

    rows = q.order_by(AirQualityObservation.observed_at.asc()).limit(limit).all()
    missing_intervals = []
    for idx in range(1, len(rows)):
        gap_hours = (rows[idx].observed_at - rows[idx - 1].observed_at).total_seconds() / 3600.0
        if gap_hours > 48.0:
            missing_intervals.append(
                {
                    "from": rows[idx - 1].observed_at.isoformat(),
                    "to": rows[idx].observed_at.isoformat(),
                    "gap_hours": round(gap_hours, 1),
                }
            )

    return {
        "observation_count": len(rows),
        "units": {"pm25": "µg/m³", "pm10": "µg/m³", "no2": "µg/m³", "so2": "µg/m³", "co": "mg/m³", "o3": "µg/m³"},
        "observations": [
            {
                "id": str(r.id),
                "station_id": str(r.station_id),
                "observed_at": r.observed_at.isoformat(),
                "pm25": r.pm25,
                "pm10": r.pm10,
                "no2": r.no2,
                "so2": r.so2,
                "co": r.co,
                "o3": r.o3,
                "aqi": r.aqi,
                "quality_flag": r.quality_flag,
            }
            for r in rows
        ],
        "missing_intervals": missing_intervals,
    }


@router.get("/air-quality/trends")
def get_air_quality_trends(
    station_id: Optional[UUID] = None,
    date_range: str = Query("all", pattern="^(all|7d|30d|90d|1y|5y)$"),
    db: Session = Depends(get_db),
):
    if not _has_table(db, "air_quality_observations"):
        return {"series": [], "station_comparison": []}

    q = db.query(AirQualityObservation)
    if station_id:
        q = q.filter(AirQualityObservation.station_id == station_id)
    if date_range != "all":
        days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365, "5y": 1825}[date_range]
        q = q.filter(AirQualityObservation.observed_at >= datetime.now(timezone.utc) - timedelta(days=days))
    rows = q.order_by(AirQualityObservation.observed_at.asc()).all()

    by_day: Dict[str, List[AirQualityObservation]] = {}
    for r in rows:
        day = r.observed_at.date().isoformat()
        by_day.setdefault(day, []).append(r)

    series = []
    for day, items in sorted(by_day.items()):
        p25 = [i.pm25 for i in items if i.pm25 is not None]
        p10 = [i.pm10 for i in items if i.pm10 is not None]
        aqis = [i.aqi for i in items if i.aqi is not None]
        no2s = [i.no2 for i in items if i.no2 is not None]
        series.append(
            {
                "date": day,
                "pm25_avg": round(sum(p25) / len(p25), 2) if p25 else None,
                "pm10_avg": round(sum(p10) / len(p10), 2) if p10 else None,
                "no2_avg": round(sum(no2s) / len(no2s), 2) if no2s else None,
                "aqi_avg": round(sum(aqis) / len(aqis), 1) if aqis else None,
                "observations": len(items),
            }
        )

    stations = {s.id: s for s in db.query(AirQualityStation).all()}
    by_st: Dict[UUID, List[AirQualityObservation]] = {}
    for r in db.query(AirQualityObservation).all():
        by_st.setdefault(r.station_id, []).append(r)

    comparison = []
    for st_id, items in by_st.items():
        st = stations.get(st_id)
        if not st:
            continue
        p25 = [i.pm25 for i in items if i.pm25 is not None]
        p10 = [i.pm10 for i in items if i.pm10 is not None]
        comparison.append(
            {
                "station_id": str(st_id),
                "station_name": st.name,
                "agency": st.agency,
                "mean_pm25": round(sum(p25) / len(p25), 2) if p25 else None,
                "mean_pm10": round(sum(p10) / len(p10), 2) if p10 else None,
                "observations": len(items),
            }
        )

    return {"series": series, "station_comparison": comparison}


@router.post("/air-quality/ingest", status_code=status.HTTP_201_CREATED)
def ingest_air_quality(
    payload: AirQualityIngestPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)),
):
    raw_bytes = json.dumps(payload.model_dump(mode="json"), sort_keys=True).encode("utf-8")
    release = DatasetRelease(
        name=payload.dataset_name,
        version=payload.version,
        provenance_type=DataProvenanceType.SIMULATED_DEMO if payload.is_simulated else DataProvenanceType.OFFICIAL_SOURCE,
        source_authority=payload.source_authority,
        source_format="json_station_feed",
        archive_sha256=hashlib.sha256(raw_bytes).hexdigest(),
        record_count=len(payload.observations),
        valid_count=len(payload.observations),
        is_simulated=payload.is_simulated,
    )
    db.add(release)
    db.flush()

    inserted = 0
    for row in payload.observations:
        st = db.query(AirQualityStation).filter(AirQualityStation.station_code == row.station_code).first()
        if not st:
            st = AirQualityStation(
                dataset_release_id=release.id,
                station_code=row.station_code,
                name=row.station_name,
                agency=row.agency,
                locality=row.locality,
                ward_name=row.ward_name,
                latitude=row.latitude,
                longitude=row.longitude,
            )
            db.add(st)
            db.flush()

        db.add(
            AirQualityObservation(
                station_id=st.id,
                dataset_release_id=release.id,
                observed_at=row.observed_at,
                pm25=row.pm25,
                pm10=row.pm10,
                no2=row.no2,
                so2=row.so2,
                co=row.co,
                o3=row.o3,
                aqi=row.aqi,
                aqi_source=row.agency if row.aqi is not None else None,
            )
        )
        inserted += 1

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="air_quality_dataset_ingested",
            entity_type="dataset_release",
            entity_id=str(release.id),
            details={"observations": inserted},
        )
    )
    db.commit()
    return {"dataset_release_id": str(release.id), "observations_ingested": inserted}


@router.get("/thermal/scenes")
def list_thermal_scenes(
    locality: Optional[str] = None,
    cloud_max_pct: float = Query(100.0, ge=0.0, le=100.0),
    db: Session = Depends(get_db),
):
    if not _has_table(db, "thermal_scenes"):
        return []
    q = db.query(ThermalScene).filter(
        or_(ThermalScene.cloud_cover_pct.is_(None), ThermalScene.cloud_cover_pct <= cloud_max_pct)
    )
    if locality and locality.lower() != "all":
        term = locality.strip().lower()
        q = q.filter(or_(func.lower(ThermalScene.locality).contains(term), func.lower(ThermalScene.ward_name).contains(term)))
    rows = q.order_by(ThermalScene.scene_date.desc()).all()
    return [
        {
            "id": str(s.id),
            "label": "Land Surface Temperature",
            "satellite": s.satellite,
            "product": s.product,
            "scene_date": s.scene_date.isoformat(),
            "spatial_resolution_m": s.spatial_resolution_m,
            "cloud_cover_pct": s.cloud_cover_pct,
            "processing_method": s.processing_method,
            "locality": s.locality or s.ward_name,
            "mean_lst_c": s.mean_lst_c,
            "min_lst_c": s.min_lst_c,
            "max_lst_c": s.max_lst_c,
            "p90_lst_c": s.p90_lst_c,
            "built_up_mean_lst_c": s.built_up_mean_lst_c,
            "vegetated_mean_lst_c": s.vegetated_mean_lst_c,
            "quality_status": s.quality_status,
        }
        for s in rows
    ]


@router.get("/thermal/summary")
def get_thermal_summary(
    locality: Optional[str] = None,
    scene_a: Optional[UUID] = None,
    scene_b: Optional[UUID] = None,
    db: Session = Depends(get_db),
):
    scenes = list_thermal_scenes(locality=locality, cloud_max_pct=35.0, db=db)
    comparison = None
    if scene_a and scene_b:
        sa = db.query(ThermalScene).filter(ThermalScene.id == scene_a).first()
        sb = db.query(ThermalScene).filter(ThermalScene.id == scene_b).first()
        if sa and sb:
            comparison = {
                "scene_a_date": sa.scene_date.isoformat(),
                "scene_a_mean_lst_c": sa.mean_lst_c,
                "scene_a_cloud_pct": sa.cloud_cover_pct,
                "scene_b_date": sb.scene_date.isoformat(),
                "scene_b_mean_lst_c": sb.mean_lst_c,
                "scene_b_cloud_pct": sb.cloud_cover_pct,
                "delta_lst_c": round(sb.mean_lst_c - sa.mean_lst_c, 2),
                "comparison_caveat": "Interpret Land Surface Temperature differences alongside season, acquisition time, and atmospheric/cloud conditions.",
            }
    return {
        "label": "Land Surface Temperature",
        "scenes": scenes,
        "comparison": comparison,
        "limitation": "Satellite Land Surface Temperature measures surface radiative emission, NOT pedestrian-level air temperature.",
    }


@router.post("/thermal/scenes", status_code=status.HTTP_201_CREATED)
def ingest_thermal_scene(
    payload: ThermalSceneCreatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)),
):
    raw_bytes = json.dumps(payload.model_dump(mode="json"), sort_keys=True).encode("utf-8")
    release = DatasetRelease(
        name=payload.dataset_name,
        version=payload.scene_date.date().isoformat(),
        provenance_type=DataProvenanceType.SIMULATED_DEMO if payload.is_simulated else DataProvenanceType.OFFICIAL_SOURCE,
        source_authority=payload.source_authority,
        source_format="landsat_c2_l2",
        archive_sha256=hashlib.sha256(raw_bytes).hexdigest(),
        record_count=1,
        valid_count=1,
        is_simulated=payload.is_simulated,
    )
    db.add(release)
    db.flush()

    scene = ThermalScene(
        dataset_release_id=release.id,
        satellite=payload.satellite,
        product=payload.product,
        scene_date=payload.scene_date,
        spatial_resolution_m=payload.spatial_resolution_m,
        cloud_cover_pct=payload.cloud_cover_pct,
        processing_method=payload.processing_method,
        locality=payload.locality,
        ward_name=payload.ward_name,
        mean_lst_c=payload.mean_lst_c,
        min_lst_c=payload.min_lst_c,
        max_lst_c=payload.max_lst_c,
        p90_lst_c=payload.p90_lst_c,
        built_up_mean_lst_c=payload.built_up_mean_lst_c,
        vegetated_mean_lst_c=payload.vegetated_mean_lst_c,
    )
    db.add(scene)
    db.commit()
    return {"id": str(scene.id), "dataset_release_id": str(release.id), "label": "Land Surface Temperature"}


@router.get("/vegetation/scenes")
def list_vegetation_scenes(
    locality: Optional[str] = None,
    cloud_max_pct: float = Query(100.0, ge=0.0, le=100.0),
    db: Session = Depends(get_db),
):
    if not _has_table(db, "vegetation_scenes"):
        return []
    q = db.query(VegetationScene).filter(
        or_(VegetationScene.cloud_cover_pct.is_(None), VegetationScene.cloud_cover_pct <= cloud_max_pct)
    )
    if locality and locality.lower() != "all":
        term = locality.strip().lower()
        q = q.filter(or_(func.lower(VegetationScene.locality).contains(term), func.lower(VegetationScene.ward_name).contains(term)))
    rows = q.order_by(VegetationScene.scene_date.desc()).all()
    return [
        {
            "id": str(s.id),
            "satellite": s.satellite,
            "product": s.product,
            "scene_date": s.scene_date.isoformat(),
            "spatial_resolution_m": s.spatial_resolution_m,
            "cloud_cover_pct": s.cloud_cover_pct,
            "locality": s.locality or s.ward_name,
            "mean_ndvi": s.mean_ndvi,
            "min_ndvi": s.min_ndvi,
            "max_ndvi": s.max_ndvi,
            "mean_evi": s.mean_evi,
            "pixel_count": s.pixel_count,
            "distribution_buckets": s.distribution_buckets,
            "processing_status": s.processing_status,
            "processing_method": s.processing_method,
            "job_id": s.job_id,
        }
        for s in rows
    ]


@router.post("/vegetation/process", status_code=status.HTTP_201_CREATED)
def process_vegetation_scene(
    payload: VegetationProcessPayload,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)),
):
    if len(payload.red_b4_values) != len(payload.nir_b8_values):
        raise HTTPException(status_code=400, detail="red_b4_values and nir_b8_values must have equal length")

    raw_bytes = json.dumps(payload.model_dump(mode="json"), sort_keys=True).encode("utf-8")
    release = DatasetRelease(
        name=payload.dataset_name,
        version=payload.scene_date.date().isoformat(),
        provenance_type=DataProvenanceType.SIMULATED_DEMO if payload.is_simulated else DataProvenanceType.DERIVED,
        source_authority=payload.source_authority,
        source_format="sentinel2_l2a_bands",
        archive_sha256=hashlib.sha256(raw_bytes).hexdigest(),
        record_count=len(payload.red_b4_values),
        valid_count=len(payload.red_b4_values),
        is_simulated=payload.is_simulated,
    )
    db.add(release)
    db.flush()

    job_id = f"S2-{secrets.token_hex(4).upper()}"
    red_mean = sum(payload.red_b4_values) / len(payload.red_b4_values)
    nir_mean = sum(payload.nir_b8_values) / len(payload.nir_b8_values)
    blue_mean = (
        sum(payload.blue_b2_values) / len(payload.blue_b2_values)
        if payload.blue_b2_values
        else None
    )

    scene = VegetationScene(
        dataset_release_id=release.id,
        scene_date=payload.scene_date,
        cloud_cover_pct=payload.cloud_cover_pct,
        locality=payload.locality,
        ward_name=payload.ward_name,
        red_band_mean=round(red_mean, 4),
        nir_band_mean=round(nir_mean, 4),
        blue_band_mean=round(blue_mean, 4) if blue_mean is not None else None,
        processing_status="queued" if payload.run_async else "completed",
        job_id=job_id,
    )
    db.add(scene)
    db.flush()

    if payload.run_async:
        db.commit()
        background_tasks.add_task(
            _complete_vegetation_job,
            scene.id,
            payload.red_b4_values,
            payload.nir_b8_values,
            payload.blue_b2_values,
        )
        return {"id": str(scene.id), "job_id": job_id, "processing_status": "queued"}

    try:
        ndvi_vals: List[float] = []
        evi_vals: List[float] = []
        for idx, (r, n) in enumerate(zip(payload.red_b4_values, payload.nir_b8_values)):
            v = compute_ndvi(n, r)
            if v is not None:
                ndvi_vals.append(v)
            if payload.blue_b2_values and idx < len(payload.blue_b2_values):
                e = compute_evi(n, r, payload.blue_b2_values[idx])
                if e is not None:
                    evi_vals.append(e)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    buckets = [
        {"range": "<0.0 (Water/Built)", "count": sum(1 for v in ndvi_vals if v < 0.0)},
        {"range": "0.0-0.2 (Bare/Sparse)", "count": sum(1 for v in ndvi_vals if 0.0 <= v < 0.2)},
        {"range": "0.2-0.4 (Moderate)", "count": sum(1 for v in ndvi_vals if 0.2 <= v < 0.4)},
        {"range": ">=0.4 (Dense Veg)", "count": sum(1 for v in ndvi_vals if v >= 0.4)},
    ]
    scene.mean_ndvi = round(sum(ndvi_vals) / len(ndvi_vals), 4) if ndvi_vals else None
    scene.min_ndvi = min(ndvi_vals) if ndvi_vals else None
    scene.max_ndvi = max(ndvi_vals) if ndvi_vals else None
    scene.mean_evi = round(sum(evi_vals) / len(evi_vals), 4) if evi_vals else None
    scene.pixel_count = len(ndvi_vals)
    scene.distribution_buckets = buckets
    db.commit()

    return {
        "id": str(scene.id),
        "dataset_release_id": str(release.id),
        "job_id": job_id,
        "processing_status": "completed",
        "mean_ndvi": scene.mean_ndvi,
        "min_ndvi": scene.min_ndvi,
        "max_ndvi": scene.max_ndvi,
        "mean_evi": scene.mean_evi,
        "distribution_buckets": buckets,
        "formula": "NDVI = (B8 - B4) / (B8 + B4)",
    }


@router.get("/vegetation/results")
def get_vegetation_results(
    locality: Optional[str] = None,
    scene_a: Optional[UUID] = None,
    scene_b: Optional[UUID] = None,
    db: Session = Depends(get_db),
):
    scenes = [
        s
        for s in list_vegetation_scenes(locality=locality, cloud_max_pct=30.0, db=db)
        if s["processing_status"] == "completed"
    ]
    change_detection = None
    if scene_a and scene_b:
        sa = db.query(VegetationScene).filter(VegetationScene.id == scene_a).first()
        sb = db.query(VegetationScene).filter(VegetationScene.id == scene_b).first()
        if sa and sb and sa.mean_ndvi is not None and sb.mean_ndvi is not None:
            change_detection = {
                "scene_a_date": sa.scene_date.isoformat(),
                "scene_a_mean_ndvi": sa.mean_ndvi,
                "scene_b_date": sb.scene_date.isoformat(),
                "scene_b_mean_ndvi": sb.mean_ndvi,
                "delta_ndvi": round(sb.mean_ndvi - sa.mean_ndvi, 4),
            }
    return {
        "scenes": scenes,
        "change_detection": change_detection,
        "scientific_limitation": "NDVI is a 10m canopy/surface reflectance indicator and does NOT diagnose biological health of an individual tree.",
    }


@router.get("/rainfall")
def get_rainfall_and_climate(
    locality: Optional[str] = None,
    date_range: str = Query("all", pattern="^(all|7d|30d|90d|1y|5y)$"),
    db: Session = Depends(get_db),
):
    if not _has_table(db, "climate_rainfall_records"):
        return {"records": [], "summary": None}
    q = db.query(ClimateRainfallRecord)
    if locality and locality.lower() != "all":
        term = locality.strip().lower()
        q = q.filter(or_(func.lower(ClimateRainfallRecord.locality).contains(term), func.lower(ClimateRainfallRecord.ward_name).contains(term)))
    if date_range != "all":
        days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365, "5y": 1825}[date_range]
        q = q.filter(ClimateRainfallRecord.period_start >= datetime.now(timezone.utc) - timedelta(days=days))
    rows = q.order_by(ClimateRainfallRecord.period_start.asc()).all()
    if not rows:
        return {"records": [], "summary": None}
    total_rain = round(sum(r.rainfall_mm for r in rows), 1)
    anomalies = [r.anomaly_mm for r in rows if r.anomaly_mm is not None]
    return {
        "summary": {
            "total_rainfall_mm": total_rain,
            "mean_anomaly_mm": round(sum(anomalies) / len(anomalies), 1) if anomalies else None,
            "periods_count": len(rows),
            "providers": sorted({r.provider for r in rows}),
            "source_types": sorted({r.source_type for r in rows}),
        },
        "records": [
            {
                "id": str(r.id),
                "source_type": r.source_type,
                "provider": r.provider,
                "locality": r.locality or r.ward_name,
                "period_start": r.period_start.isoformat(),
                "period_end": r.period_end.isoformat(),
                "spatial_resolution": r.spatial_resolution,
                "temporal_resolution": r.temporal_resolution,
                "rainfall_mm": r.rainfall_mm,
                "historical_normal_mm": r.historical_normal_mm,
                "anomaly_mm": r.anomaly_mm,
                "mean_temp_c": r.mean_temp_c,
            }
            for r in rows
        ],
    }


@router.post("/rainfall/ingest", status_code=status.HTTP_201_CREATED)
def ingest_rainfall(
    payload: ClimateRainfallIngestPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)),
):
    raw_bytes = json.dumps(payload.model_dump(mode="json"), sort_keys=True).encode("utf-8")
    release = DatasetRelease(
        name=payload.dataset_name,
        version="climate-series",
        provenance_type=DataProvenanceType.SIMULATED_DEMO if payload.is_simulated else DataProvenanceType.OFFICIAL_SOURCE,
        source_authority=payload.source_authority,
        source_format="climate_series_json",
        archive_sha256=hashlib.sha256(raw_bytes).hexdigest(),
        record_count=len(payload.records),
        valid_count=len(payload.records),
        is_simulated=payload.is_simulated,
    )
    db.add(release)
    db.flush()

    for row in payload.records:
        anomaly = (
            round(row.rainfall_mm - row.historical_normal_mm, 2)
            if row.historical_normal_mm is not None
            else None
        )
        db.add(
            ClimateRainfallRecord(
                dataset_release_id=release.id,
                source_type=row.source_type,
                provider=row.provider,
                locality=row.locality,
                ward_name=row.ward_name,
                period_start=row.period_start,
                period_end=row.period_end,
                spatial_resolution=row.spatial_resolution,
                temporal_resolution=row.temporal_resolution,
                rainfall_mm=row.rainfall_mm,
                historical_normal_mm=row.historical_normal_mm,
                anomaly_mm=anomaly,
                mean_temp_c=row.mean_temp_c,
            )
        )
    db.commit()
    return {"dataset_release_id": str(release.id), "records_ingested": len(payload.records)}


@router.get("/hotspots")
def get_environmental_hotspots(
    locality: Optional[str] = None,
    min_lst_c: float = Query(34.0, ge=15.0, le=60.0),
    max_ndvi: float = Query(0.25, ge=-1.0, le=1.0),
    min_pm25: float = Query(60.0, ge=0.0, le=500.0),
    min_tree_count: int = Query(10, ge=0, le=500),
    db: Session = Depends(get_db),
):
    return detect_environmental_hotspots(
        db,
        locality=locality,
        min_lst_c=min_lst_c,
        max_ndvi=max_ndvi,
        min_pm25=min_pm25,
        min_tree_count=min_tree_count,
    )


@router.post("/analysis", status_code=status.HTTP_201_CREATED)
def create_environmental_analysis(
    payload: EnvironmentalAnalysisCreatePayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)),
):
    overview = get_locality_environmental_summary(db, locality=payload.locality, date_range=payload.date_range)
    hs_res = detect_environmental_hotspots(
        db,
        locality=payload.locality,
        min_lst_c=payload.min_lst_c,
        max_ndvi=payload.max_ndvi,
        min_pm25=payload.min_pm25,
        min_tree_count=payload.min_tree_count,
    )
    ref = f"ENV-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(2).upper()}"
    rec = EnvironmentalAnalysisRecord(
        analysis_reference=ref,
        locality=payload.locality,
        ward_name=payload.ward_name,
        criteria=hs_res["criteria"],
        hotspots=hs_res["hotspots"],
        dataset_release_ids=[r["id"] for r in overview["dataset_releases"]],
        processing_assumptions={
            "date_range": payload.date_range,
            "scientific_limitation": hs_res["scientific_limitation"],
        },
        report_payload={"overview": overview, "hotspots": hs_res["hotspots"], "locality": payload.locality},
        created_by_id=current_user.id,
    )
    db.add(rec)
    db.commit()
    return {
        "id": str(rec.id),
        "analysis_reference": ref,
        "locality": rec.locality,
        "dataset_release_ids": rec.dataset_release_ids,
        "hotspots": rec.hotspots,
    }


@router.get("/analysis/{analysis_id}")
def get_environmental_analysis(analysis_id: UUID, db: Session = Depends(get_db)):
    rec = db.query(EnvironmentalAnalysisRecord).filter(EnvironmentalAnalysisRecord.id == analysis_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Environmental analysis record not found")
    return {
        "id": str(rec.id),
        "analysis_reference": rec.analysis_reference,
        "locality": rec.locality,
        "criteria": rec.criteria,
        "hotspots": rec.hotspots,
        "dataset_release_ids": rec.dataset_release_ids,
        "processing_assumptions": rec.processing_assumptions,
        "report_payload": rec.report_payload,
        "created_at": rec.created_at.isoformat(),
    }


@router.post("/reports")
def generate_environmental_report(
    payload: EnvironmentalReportRequest,
    db: Session = Depends(get_db),
    _: Optional[User] = Depends(get_current_user_optional),
):
    overview = get_locality_environmental_summary(db, locality=payload.locality, date_range=payload.date_range)
    hs_res = detect_environmental_hotspots(db, locality=payload.locality)
    report_obj = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "locality": payload.locality,
        "date_range": payload.date_range,
        "overview": overview,
        "hotspots": hs_res["hotspots"],
        "scientific_limitation": hs_res["scientific_limitation"],
    }
    if payload.format == "csv":
        csv_text = export_analysis_csv(report_obj)
        return Response(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="canopyguard-env-{payload.locality}.csv"'},
        )
    if payload.format == "geojson":
        fc = {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [h["longitude"], h["latitude"]]},
                    "properties": h,
                }
                for h in hs_res["hotspots"]
            ],
        }
        return Response(
            content=json.dumps(fc, indent=2),
            media_type="application/geo+json",
            headers={"Content-Disposition": f'attachment; filename="canopyguard-env-{payload.locality}.geojson"'},
        )
    return report_obj
