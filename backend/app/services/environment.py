import csv
import io
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from sqlalchemy import func, inspect, or_
from sqlalchemy.orm import Session

from app.models import (
    AirQualityObservation,
    AirQualityStation,
    ClimateRainfallRecord,
    DatasetRelease,
    ThermalScene,
    Tree,
    VegetationScene,
)
from app.services.cases import haversine_meters


def _has_table(db: Session, name: str) -> bool:
    return inspect(db.get_bind()).has_table(name)


def compute_ndvi(nir_b8: float, red_b4: float) -> Optional[float]:
    """
    Sentinel-2 Normalized Difference Vegetation Index:
    NDVI = (NIR - RED) / (NIR + RED) where B8 = NIR and B4 = RED.
    """
    if nir_b8 < 0 or red_b4 < 0:
        raise ValueError("Reflectance band values (B8, B4) must be non-negative")
    denom = nir_b8 + red_b4
    if denom == 0:
        return None
    val = (nir_b8 - red_b4) / denom
    return round(max(-1.0, min(1.0, val)), 4)


def compute_evi(nir_b8: float, red_b4: float, blue_b2: Optional[float]) -> Optional[float]:
    """
    Enhanced Vegetation Index when Sentinel-2 B2 (Blue) reflectance is supplied alongside B8 and B4.
    Scales DN integers (>1.0) by 1/10000 automatically when surface reflectance is stored as L2A scaled int.
    """
    if blue_b2 is None:
        return None
    if blue_b2 < 0 or nir_b8 < 0 or red_b4 < 0:
        raise ValueError("Reflectance band values (B2, B4, B8) must be non-negative")
    scale = 10000.0 if max(nir_b8, red_b4, blue_b2) > 1.5 else 1.0
    nir = nir_b8 / scale
    red = red_b4 / scale
    blue = blue_b2 / scale
    denom = nir + 6.0 * red - 7.5 * blue + 1.0
    if abs(denom) < 1e-6:
        return None
    evi = 2.5 * (nir - red) / denom
    return round(max(-1.0, min(1.0, evi)), 4)


def _locality_centroid(db: Session, locality: Optional[str]) -> Tuple[Optional[float], Optional[float]]:
    q = db.query(func.avg(Tree.latitude), func.avg(Tree.longitude))
    if locality and locality.lower() != "all":
        loc_l = locality.strip().lower()
        q = q.filter(
            or_(
                func.lower(func.trim(Tree.ward_name)) == loc_l,
                func.lower(func.trim(Tree.locality)) == loc_l,
            )
        )
    row = q.first()
    if row and row[0] is not None and row[1] is not None:
        return float(row[0]), float(row[1])
    return 12.9716, 77.5946


def _match_locality_clause(col_locality, col_ward, locality: Optional[str]):
    if not locality or locality.lower() == "all":
        return None
    term = locality.strip().lower()
    return or_(
        func.lower(func.trim(col_locality)).contains(term),
        func.lower(func.trim(col_ward)).contains(term),
    )


def get_locality_environmental_summary(
    db: Session,
    locality: Optional[str] = None,
    date_range: str = "all",
    cloud_max_pct: float = 30.0,
) -> Dict[str, Any]:
    """
    Shared Page 10 (GreenPulse) + Page 11 (Environmental Stress Laboratory)
    evidence-backed locality environmental summary. Never fabricates missing indicators.
    """
    now = datetime.now(timezone.utc)
    cutoff: Optional[datetime] = None
    if date_range in ("7d", "30d", "90d", "1y", "5y"):
        days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365, "5y": 1825}[date_range]
        cutoff = now - timedelta(days=days)

    centroid_lat, centroid_lng = _locality_centroid(db, locality)
    release_ids: set[UUID] = set()
    data_gaps: List[str] = []

    # 1. Air Quality (CPCB / KSPCB / OpenCity)
    latest_aq = None
    nearest_station_info: Optional[Dict[str, Any]] = None
    aq_obs_count = 0

    if _has_table(db, "air_quality_stations") and _has_table(db, "air_quality_observations"):
        stations = db.query(AirQualityStation).all()
        if stations:
            ranked = []
            for st in stations:
                dist_km = round(
                    haversine_meters(centroid_lat or 12.9716, centroid_lng or 77.5946, st.latitude, st.longitude)
                    / 1000.0,
                    2,
                )
                ranked.append((dist_km, st))
            ranked.sort(key=lambda x: x[0])

            # Prefer station in matching locality, otherwise closest Bengaluru station with distance disclosed
            matched = [
                x
                for x in ranked
                if locality
                and locality.lower() != "all"
                and (
                    (x[1].locality and locality.lower() in x[1].locality.lower())
                    or (x[1].ward_name and locality.lower() in x[1].ward_name.lower())
                )
            ]
            chosen_dist_km, chosen_st = matched[0] if matched else ranked[0]
            obs_q = db.query(AirQualityObservation).filter(AirQualityObservation.station_id == chosen_st.id)
            if cutoff:
                obs_q = obs_q.filter(AirQualityObservation.observed_at >= cutoff)
            aq_obs_count = obs_q.count()
            latest_obs = obs_q.order_by(AirQualityObservation.observed_at.desc()).first()
            if latest_obs:
                release_ids.add(latest_obs.dataset_release_id)
                latest_aq = {
                    "pm25": latest_obs.pm25,
                    "pm10": latest_obs.pm10,
                    "no2": latest_obs.no2,
                    "so2": latest_obs.so2,
                    "co": latest_obs.co,
                    "o3": latest_obs.o3,
                    "aqi": latest_obs.aqi,
                    "aqi_source": latest_obs.aqi_source,
                    "observed_at": latest_obs.observed_at.isoformat(),
                    "unit": "µg/m³",
                }
            nearest_station_info = {
                "id": str(chosen_st.id),
                "station_code": chosen_st.station_code,
                "name": chosen_st.name,
                "agency": chosen_st.agency,
                "locality": chosen_st.locality or chosen_st.ward_name,
                "distance_km": chosen_dist_km,
                "operating_status": chosen_st.operating_status,
                "observations_count": aq_obs_count,
            }
        else:
            data_gaps.append("No CPCB/KSPCB/OpenCity air-quality monitoring stations ingested yet.")
    else:
        data_gaps.append("Air-quality station tables not initialized.")

    if nearest_station_info and not latest_aq:
        data_gaps.append(f"No air-quality observations available for station {nearest_station_info['name']} in selected window.")

    # 2. Urban Heat / Land Surface Temperature (Landsat C2 L2)
    latest_thermal: Optional[Dict[str, Any]] = None
    if _has_table(db, "thermal_scenes"):
        tq = db.query(ThermalScene).filter(
            or_(ThermalScene.cloud_cover_pct.is_(None), ThermalScene.cloud_cover_pct <= cloud_max_pct)
        )
        clause = _match_locality_clause(ThermalScene.locality, ThermalScene.ward_name, locality)
        if clause is not None:
            tq = tq.filter(clause)
        if cutoff:
            tq = tq.filter(ThermalScene.scene_date >= cutoff)
        ts = tq.order_by(ThermalScene.scene_date.desc()).first()
        if ts:
            release_ids.add(ts.dataset_release_id)
            latest_thermal = {
                "id": str(ts.id),
                "label": "Land Surface Temperature",
                "mean_lst_c": ts.mean_lst_c,
                "min_lst_c": ts.min_lst_c,
                "max_lst_c": ts.max_lst_c,
                "p90_lst_c": ts.p90_lst_c,
                "built_up_mean_lst_c": ts.built_up_mean_lst_c,
                "vegetated_mean_lst_c": ts.vegetated_mean_lst_c,
                "unit": "°C (Satellite Land Surface Temperature)",
                "satellite": ts.satellite,
                "product": ts.product,
                "scene_date": ts.scene_date.isoformat(),
                "spatial_resolution_m": ts.spatial_resolution_m,
                "cloud_cover_pct": ts.cloud_cover_pct,
                "processing_method": ts.processing_method,
            }
        else:
            data_gaps.append("No cloud-filtered USGS Landsat Land Surface Temperature scene available for this selection.")

    # 3. Vegetation Index (Sentinel-2 NDVI / EVI)
    latest_veg: Optional[Dict[str, Any]] = None
    if _has_table(db, "vegetation_scenes"):
        vq = db.query(VegetationScene).filter(
            VegetationScene.processing_status == "completed",
            or_(VegetationScene.cloud_cover_pct.is_(None), VegetationScene.cloud_cover_pct <= cloud_max_pct),
        )
        clause = _match_locality_clause(VegetationScene.locality, VegetationScene.ward_name, locality)
        if clause is not None:
            vq = vq.filter(clause)
        if cutoff:
            vq = vq.filter(VegetationScene.scene_date >= cutoff)
        vs = vq.order_by(VegetationScene.scene_date.desc()).first()
        if vs:
            release_ids.add(vs.dataset_release_id)
            latest_veg = {
                "id": str(vs.id),
                "mean_ndvi": vs.mean_ndvi,
                "min_ndvi": vs.min_ndvi,
                "max_ndvi": vs.max_ndvi,
                "mean_evi": vs.mean_evi,
                "satellite": vs.satellite,
                "product": vs.product,
                "scene_date": vs.scene_date.isoformat(),
                "spatial_resolution_m": vs.spatial_resolution_m,
                "cloud_cover_pct": vs.cloud_cover_pct,
                "processing_method": vs.processing_method,
                "note": "10m Sentinel-2 pixel index covers mixed urban surfaces and is NOT an individual tree health diagnosis.",
            }
        else:
            data_gaps.append("No cloud-filtered Copernicus Sentinel-2 vegetation scene processed for this selection.")

    # 4. Rainfall & Climate (KSNDMC / ERA5-Land)
    climate_summary: Optional[Dict[str, Any]] = None
    if _has_table(db, "climate_rainfall_records"):
        cq = db.query(ClimateRainfallRecord)
        clause = _match_locality_clause(ClimateRainfallRecord.locality, ClimateRainfallRecord.ward_name, locality)
        if clause is not None:
            cq = cq.filter(clause)
        if cutoff:
            cq = cq.filter(ClimateRainfallRecord.period_start >= cutoff)
        c_rows = cq.order_by(ClimateRainfallRecord.period_start.desc()).all()
        if c_rows:
            for r in c_rows:
                release_ids.add(r.dataset_release_id)
            total_rain = round(sum(r.rainfall_mm for r in c_rows), 1)
            anomalies = [r.anomaly_mm for r in c_rows if r.anomaly_mm is not None]
            temps = [r.mean_temp_c for r in c_rows if r.mean_temp_c is not None]
            latest_c = c_rows[0]
            climate_summary = {
                "periods_count": len(c_rows),
                "total_rainfall_mm": total_rain,
                "mean_anomaly_mm": round(sum(anomalies) / len(anomalies), 1) if anomalies else None,
                "mean_temp_c": round(sum(temps) / len(temps), 2) if temps else None,
                "latest_period_start": latest_c.period_start.isoformat(),
                "latest_period_end": latest_c.period_end.isoformat(),
                "provider": latest_c.provider,
                "source_type": latest_c.source_type,
                "spatial_resolution": latest_c.spatial_resolution,
                "temporal_resolution": latest_c.temporal_resolution,
            }
        else:
            data_gaps.append("No KSNDMC or ERA5-Land rainfall/climate series ingested for this locality.")

    active_sources = sum(
        [1 if latest_aq else 0, 1 if latest_thermal else 0, 1 if latest_veg else 0, 1 if climate_summary else 0]
    )

    releases = (
        db.query(DatasetRelease).filter(DatasetRelease.id.in_(release_ids)).all()
        if release_ids
        else []
    )

    return {
        "locality": locality or "Bengaluru Citywide",
        "date_range": date_range,
        "cloud_max_pct": cloud_max_pct,
        "air_quality": latest_aq,
        "air_quality_station": nearest_station_info,
        "thermal_lst": latest_thermal,
        "vegetation_ndvi": latest_veg,
        "climate_rainfall": climate_summary,
        "source_coverage": {
            "active_domains": active_sources,
            "total_domains": 4,
            "status_label": f"{active_sources} of 4 environmental domains connected",
        },
        "data_gaps": data_gaps,
        "dataset_releases": [
            {
                "id": str(r.id),
                "name": r.name,
                "version": r.version,
                "source_authority": r.source_authority,
                "provenance_type": r.provenance_type.value,
                "source_date": r.source_date,
                "archive_sha256": r.archive_sha256,
                "is_simulated": r.is_simulated,
            }
            for r in releases
        ],
    }


def detect_environmental_hotspots(
    db: Session,
    *,
    locality: Optional[str] = None,
    min_lst_c: float = 34.0,
    max_ndvi: float = 0.25,
    min_pm25: float = 60.0,
    min_tree_count: int = 10,
) -> Dict[str, Any]:
    """
    Explainable spatial hotspot assessment combining genuine recorded Thermal LST,
    Sentinel-2 NDVI, CPCB/KSPCB station observations, and Tree Registry density.
    Explicitly separates correlation signals from causal attribution.
    """
    wards = sorted(
        {
            w[0].strip()
            for w in db.query(Tree.ward_name).filter(Tree.ward_name.isnot(None)).distinct().all()
            if w[0] and w[0].strip()
        }
    )
    if locality and locality.lower() != "all":
        term = locality.strip().lower()
        filtered_wards = [w for w in wards if term in w.lower()]
        wards = filtered_wards or [locality.strip()]

    hotspots: List[Dict[str, Any]] = []
    for ward in wards:
        summary = get_locality_environmental_summary(db, locality=ward)
        reasons: List[str] = []
        supporting_obs = 0
        timestamps: List[str] = []

        lst = summary.get("thermal_lst")
        if lst and lst["mean_lst_c"] >= min_lst_c:
            reasons.append(f"Satellite Land Surface Temperature {lst['mean_lst_c']}°C >= {min_lst_c}°C threshold")
            supporting_obs += 1
            timestamps.append(lst["scene_date"])

        veg = summary.get("vegetation_ndvi")
        if veg and veg.get("mean_ndvi") is not None and veg["mean_ndvi"] <= max_ndvi:
            reasons.append(f"Mean Sentinel-2 NDVI {veg['mean_ndvi']} <= {max_ndvi} threshold")
            supporting_obs += 1
            timestamps.append(veg["scene_date"])

        aq = summary.get("air_quality")
        st = summary.get("air_quality_station")
        if aq and aq.get("pm25") is not None and aq["pm25"] >= min_pm25 and st:
            reasons.append(
                f"Nearest station ({st['name']}, {st['distance_km']} km) PM2.5 = {aq['pm25']} µg/m³ >= {min_pm25}"
            )
            supporting_obs += st.get("observations_count", 1)
            timestamps.append(aq["observed_at"])

        tree_count = (
            db.query(func.count(Tree.id))
            .filter(func.lower(func.trim(Tree.ward_name)) == ward.lower())
            .scalar()
            or 0
        )
        if tree_count < min_tree_count:
            reasons.append(f"Sparse mapped tree inventory ({tree_count} trees < {min_tree_count})")

        if reasons:
            confidence = (
                "High (multi-source)"
                if supporting_obs >= 2
                else ("Moderate (single remote-sensing/station signal)" if supporting_obs == 1 else "Inventory gap only")
            )
            c_lat, c_lng = _locality_centroid(db, ward)
            hotspots.append(
                {
                    "locality": ward,
                    "latitude": c_lat,
                    "longitude": c_lng,
                    "supporting_indicators": reasons,
                    "supporting_observations_count": supporting_obs,
                    "tree_count": tree_count,
                    "timestamps": timestamps,
                    "spatial_resolution": "Mixed (10m Sentinel-2 / 30-100m Landsat / Point station)",
                    "confidence": confidence,
                    "recommended_investigation": "Verify shade deficit, traffic emissions context, and soil permeability via on-site survey before attributing causation.",
                }
            )

    return {
        "criteria": {
            "min_lst_c": min_lst_c,
            "max_ndvi": max_ndvi,
            "min_pm25": min_pm25,
            "min_tree_count": min_tree_count,
        },
        "hotspots": hotspots,
        "scientific_limitation": (
            "Co-location of elevated Land Surface Temperature, low NDVI, or station PM2.5 does not establish "
            "direct causation; urban morphology, traffic density, wind, cloud conditions, and season co-vary."
        ),
    }


def export_analysis_csv(analysis_data: Dict[str, Any]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Section", "Metric", "Value", "Unit / Context"])
    loc = analysis_data.get("locality", "Bengaluru")
    summary = analysis_data.get("overview", {})

    aq = summary.get("air_quality") or {}
    st = summary.get("air_quality_station") or {}
    writer.writerow(["Air Quality", "PM2.5", aq.get("pm25", "Not recorded"), f"µg/m³ ({st.get('name', 'No station')})"])
    writer.writerow(["Air Quality", "PM10", aq.get("pm10", "Not recorded"), "µg/m³"])

    lst = summary.get("thermal_lst") or {}
    writer.writerow(["Thermal", "Land Surface Temperature (Mean)", lst.get("mean_lst_c", "Not recorded"), lst.get("product", "Not connected")])

    veg = summary.get("vegetation_ndvi") or {}
    writer.writerow(["Vegetation", "Mean Sentinel-2 NDVI", veg.get("mean_ndvi", "Not recorded"), veg.get("processing_method", "Not connected")])

    clim = summary.get("climate_rainfall") or {}
    writer.writerow(["Rainfall", "Total Rainfall", clim.get("total_rainfall_mm", "Not recorded"), clim.get("provider", "Not connected")])

    for hs in analysis_data.get("hotspots", []):
        writer.writerow(["Hotspot", hs.get("locality"), "; ".join(hs.get("supporting_indicators", [])), hs.get("confidence")])

    writer.writerow(["Locality Evaluated", loc, summary.get("source_coverage", {}).get("status_label", ""), ""])
    return buf.getvalue()
