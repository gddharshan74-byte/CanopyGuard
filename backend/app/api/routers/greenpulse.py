from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import AuditLog, GreenPulseAssessment, Tree, User, UserRole
from app.services.environment import get_locality_environmental_summary

router = APIRouter(prefix="/greenpulse", tags=["GreenPulse Locality Intelligence"])


class GreenPulseAssessRequest(BaseModel):
    locality_name: str = Field(min_length=2, max_length=255)
    ward_code: Optional[str] = None
    target_trees_per_ha: float = Field(25.0, ge=5.0, le=150.0)
    eligible_corridor_area_ha: float = Field(4.0, ge=0.1, le=500.0)


@router.get("")
def list_assessments(db: Session = Depends(get_db)):
    rows = db.query(GreenPulseAssessment).order_by(GreenPulseAssessment.created_at.desc()).limit(50).all()
    return [
        {
            "id": str(a.id),
            "locality_name": a.locality_name,
            "ward_code": a.ward_code,
            "indicators": a.indicators,
            "data_gaps": a.data_gaps,
            "recommendations": a.recommendations,
            "is_simulated": a.is_simulated,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]


@router.get("/{assessment_id}")
def get_assessment(assessment_id: UUID, db: Session = Depends(get_db)):
    a = db.query(GreenPulseAssessment).filter(GreenPulseAssessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="GreenPulse assessment not found")
    return {
        "id": str(a.id),
        "locality_name": a.locality_name,
        "ward_code": a.ward_code,
        "indicators": a.indicators,
        "data_gaps": a.data_gaps,
        "recommendations": a.recommendations,
        "is_simulated": a.is_simulated,
        "created_at": a.created_at.isoformat(),
    }


@router.post("/assess")
def run_greenpulse_assessment(
    payload: GreenPulseAssessRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles(UserRole.COORDINATOR, UserRole.RESEARCHER, UserRole.ADMIN)
    ),
):
    """
    Generate an evidence-backed GreenPulse indicator scorecard for a locality.
    Reports observed tree counts and clearly documents missing environmental layers
    rather than fabricating air-quality or LST measurements.
    """
    trees_in_locality = (
        db.query(Tree)
        .filter(
            (Tree.ward_name.ilike(f"%{payload.locality_name}%"))
            | (Tree.locality.ilike(f"%{payload.locality_name}%"))
        )
        .all()
    )
    total_count = len(trees_in_locality)
    simulated_count = sum(1 for t in trees_in_locality if t.is_simulated)
    official_count = total_count - simulated_count
    distinct_species = len(
        {t.species_scientific or t.species_common for t in trees_in_locality if t.species_scientific or t.species_common}
    )

    estimated_sapling_capacity = int(payload.eligible_corridor_area_ha * payload.target_trees_per_ha)

    env_summary = get_locality_environmental_summary(db, locality=payload.locality_name)
    aq_ctx = env_summary["air_quality"] or {
        "value": None,
        "status": "Not yet connected — requires CPCB/KSPCB station feed",
    }
    if env_summary["air_quality"] and env_summary["air_quality_station"]:
        aq_ctx = {
            "value": env_summary["air_quality"].get("pm25"),
            "unit": "µg/m³ (PM2.5)",
            "station": env_summary["air_quality_station"]["name"],
            "distance_km": env_summary["air_quality_station"]["distance_km"],
            "observed_at": env_summary["air_quality"]["observed_at"],
            "status": f"Connected ({env_summary['air_quality_station']['agency']})",
        }

    lst_ctx = env_summary["thermal_lst"] or {
        "value": None,
        "status": "Not yet connected — requires Landsat/Sentinel thermal layer",
    }
    if env_summary["thermal_lst"]:
        lst_ctx = {
            "value": env_summary["thermal_lst"]["mean_lst_c"],
            "unit": "°C (Land Surface Temperature)",
            "product": env_summary["thermal_lst"]["product"],
            "scene_date": env_summary["thermal_lst"]["scene_date"],
            "status": "Connected (Landsat LST)",
        }

    indicators = {
        "observed_tree_count": {
            "value": total_count,
            "official_count": official_count,
            "simulated_count": simulated_count,
            "source": "CanopyGuard Tree Registry",
            "provenance": "Simulated demo" if simulated_count == total_count and total_count > 0 else "Mixed / Official",
        },
        "observed_species_richness": {
            "value": distinct_species,
            "unit": "distinct species",
            "source": "CanopyGuard Tree Registry",
        },
        "air_quality_context": aq_ctx,
        "land_surface_temp": lst_ctx,
        "vegetation_ndvi": env_summary["vegetation_ndvi"] or {"value": None, "status": "Not connected — requires Sentinel-2 scene"},
        "climate_rainfall": env_summary["climate_rainfall"] or {"value": None, "status": "Not connected — requires KSNDMC/ERA5-Land series"},
        "planting_scenario_estimate": {
            "eligible_corridor_ha": payload.eligible_corridor_area_ha,
            "target_density_per_ha": payload.target_trees_per_ha,
            "estimated_sapling_slots": estimated_sapling_capacity,
            "method": "Configurable planning estimate (not an official municipal quota)",
        },
    }

    data_gaps = list(env_summary["data_gaps"])
    if official_count == 0:
        data_gaps.insert(0, "Official BBMP/KSRSAC Tree Census ZIP not yet ingested; simulated demo records are flagged.")

    recommendations = [
        "Prioritise root-zone de-paving and soil aeration for existing mature trees before new planting.",
        f"Evaluate {payload.eligible_corridor_area_ha} ha of public road-verge/park space for up to {estimated_sapling_capacity} native saplings.",
        "Schedule 12-month survival verification checks for any newly planted saplings.",
    ]

    assessment = GreenPulseAssessment(
        locality_name=payload.locality_name,
        ward_code=payload.ward_code,
        indicators=indicators,
        data_gaps=data_gaps,
        recommendations=recommendations,
        is_simulated=(official_count == 0),
    )
    db.add(assessment)
    db.flush()
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="greenpulse_assessment_created",
            entity_type="greenpulse_assessment",
            entity_id=str(assessment.id),
            details={"locality": payload.locality_name},
        )
    )
    db.commit()
    db.refresh(assessment)
    return {
        "id": str(assessment.id),
        "locality_name": assessment.locality_name,
        "indicators": assessment.indicators,
        "data_gaps": assessment.data_gaps,
        "recommendations": assessment.recommendations,
        "is_simulated": assessment.is_simulated,
    }
