"""
Idempotent database migration for Page 3 (Tree Explorer & Individual Tree Profiles):
- Creates tree_snapshots and tree_observations tables if absent
- Creates search/filter indexes on trees if absent
- Backfills immutable TreeSnapshot records for any existing trees missing one
"""

from sqlalchemy import text
from app.core.database import Base, SessionLocal, engine
from app.models import Tree, TreeSnapshot


def run_migrations() -> dict:
    Base.metadata.create_all(bind=engine)

    index_statements = [
        "CREATE INDEX IF NOT EXISTS ix_trees_species_common ON trees (species_common)",
        "CREATE INDEX IF NOT EXISTS ix_trees_species_scientific ON trees (species_scientific)",
        "CREATE INDEX IF NOT EXISTS ix_trees_health_status ON trees (health_status)",
        "CREATE INDEX IF NOT EXISTS ix_case_workflows_status ON case_workflows (internal_status)",
        "CREATE INDEX IF NOT EXISTS ix_inspection_tasks_status ON inspection_tasks (status)",
        "CREATE INDEX IF NOT EXISTS ix_risk_assessment_records_insp ON risk_assessment_records (inspection_id, is_active)",
        "CREATE INDEX IF NOT EXISTS ix_aq_obs_station_time ON air_quality_observations (station_id, observed_at)",
        "CREATE INDEX IF NOT EXISTS ix_thermal_scenes_locality_date ON thermal_scenes (locality, scene_date)",
        "CREATE INDEX IF NOT EXISTS ix_veg_scenes_locality_date ON vegetation_scenes (locality, scene_date)",
    ]
    with engine.begin() as conn:
        for stmt in index_statements:
            conn.execute(text(stmt))

    db = SessionLocal()
    backfilled = 0
    try:
        existing_snapshot_tree_ids = {
            row[0] for row in db.query(TreeSnapshot.tree_id).distinct().all()
        }
        trees = db.query(Tree).all()
        for t in trees:
            if t.id not in existing_snapshot_tree_ids:
                db.add(
                    TreeSnapshot(
                        tree_id=t.id,
                        dataset_release_id=t.dataset_release_id,
                        source_feature_id=t.external_tree_id,
                        raw_attributes=t.raw_attributes,
                        parsed_attributes={
                            "species_scientific": t.species_scientific,
                            "species_common": t.species_common,
                            "ward_name": t.ward_name,
                            "locality": t.locality,
                            "road_or_park": t.road_or_park,
                            "latitude": t.latitude,
                            "longitude": t.longitude,
                            "height_m": t.height_m,
                            "girth_cm": t.girth_cm,
                            "canopy_diameter_m": t.canopy_diameter_m,
                            "health_status": t.health_status,
                            "provenance_type": t.provenance_type.value,
                        },
                        imported_at=t.created_at,
                    )
                )
                backfilled += 1
        db.commit()
    finally:
        db.close()

    return {"status": "ok", "snapshots_backfilled": backfilled}


if __name__ == "__main__":
    print(run_migrations())
