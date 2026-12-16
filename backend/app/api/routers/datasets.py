from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import AuditLog, DataProvenanceType, DatasetRelease, Tree, TreeSnapshot, User, UserRole
from app.schemas import DatasetReleaseOut
from app.services.ingestion import compute_sha256, parse_tree_dataset, validate_and_deduplicate

router = APIRouter(prefix="/datasets", tags=["Datasets & Provenance"])


@router.get("", response_model=List[DatasetReleaseOut])
def list_datasets(db: Session = Depends(get_db)):
    return db.query(DatasetRelease).order_by(DatasetRelease.created_at.desc()).all()


@router.post("/ingest", response_model=DatasetReleaseOut, status_code=status.HTTP_201_CREATED)
async def ingest_dataset(
    file: UploadFile = File(...),
    name: str = Form(...),
    version: str = Form("1.0.0"),
    source_authority: str = Form("KSRSAC / BBMP"),
    source_date: str = Form(None),
    is_simulated: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN, UserRole.COORDINATOR)),
):
    raw_bytes = await file.read()
    sha256 = compute_sha256(raw_bytes)
    try:
        records, manifest = parse_tree_dataset(file.filename or "upload.csv", raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    valid_records, duplicates, invalid, fields_found = validate_and_deduplicate(records)
    provenance = (
        DataProvenanceType.SIMULATED_DEMO if is_simulated else DataProvenanceType.OFFICIAL_SOURCE
    )

    release = DatasetRelease(
        name=name,
        version=version,
        provenance_type=provenance,
        source_authority=source_authority,
        source_date=source_date,
        source_format=(file.filename or "unknown").split(".")[-1].lower(),
        archive_sha256=sha256,
        record_count=len(records),
        valid_count=len(valid_records),
        duplicate_count=duplicates,
        invalid_count=invalid,
        fields_found={"columns": fields_found},
        extraction_manifest=manifest,
        is_simulated=is_simulated,
    )
    db.add(release)
    db.flush()

    for rec in valid_records:
        tree = Tree(
            dataset_release_id=release.id,
            external_tree_id=rec["external_tree_id"],
            species_scientific=rec["species_scientific"],
            species_common=rec["species_common"],
            ward_name=rec["ward_name"],
            locality=rec["locality"],
            road_or_park=rec["road_or_park"],
            latitude=rec["latitude"],
            longitude=rec["longitude"],
            height_m=rec["height_m"],
            girth_cm=rec["girth_cm"],
            canopy_diameter_m=rec["canopy_diameter_m"],
            health_status=rec["health_status"],
            provenance_type=provenance,
            is_simulated=is_simulated,
            raw_attributes=rec["raw_attributes"],
        )
        db.add(tree)
        db.flush()
        db.add(
            TreeSnapshot(
                tree_id=tree.id,
                dataset_release_id=release.id,
                source_feature_id=rec["external_tree_id"],
                raw_attributes=rec["raw_attributes"],
                parsed_attributes={
                    "species_scientific": rec["species_scientific"],
                    "species_common": rec["species_common"],
                    "ward_name": rec["ward_name"],
                    "locality": rec["locality"],
                    "road_or_park": rec["road_or_park"],
                    "latitude": rec["latitude"],
                    "longitude": rec["longitude"],
                    "height_m": rec["height_m"],
                    "girth_cm": rec["girth_cm"],
                    "canopy_diameter_m": rec["canopy_diameter_m"],
                    "health_status": rec["health_status"],
                    "provenance_type": provenance.value,
                },
            )
        )

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="dataset_ingested",
            entity_type="dataset_release",
            entity_id=str(release.id),
            details={"sha256": sha256, "valid": len(valid_records), "is_simulated": is_simulated},
        )
    )
    db.commit()
    db.refresh(release)
    return release
