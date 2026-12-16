"""
Initialize CanopyGuard database tables and seed a clearly labeled
SIMULATED DEMO DATA dataset for Bengaluru if no datasets exist yet.
"""

from sqlalchemy import text
from app.core.database import Base, SessionLocal, engine
from app.core.security import get_password_hash
from app.models import (
    DataProvenanceType,
    DatasetRelease,
    Tree,
    TreeSnapshot,
    User,
    UserRole,
)


def init_db() -> None:
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Seed demo coordinator, inspector, and admin accounts if not present
        demo_users = [
            ("coordinator@canopyguard.local", "Demo Municipal Coordinator", UserRole.COORDINATOR, "Shanthala Nagar"),
            ("inspector@canopyguard.local", "Demo Field Arborist", UserRole.INSPECTOR, "Shanthala Nagar"),
            ("admin@canopyguard.local", "Demo System Administrator", UserRole.ADMIN, None),
        ]
        for email, full_name, role, ward in demo_users:
            if not db.query(User).filter(User.email == email).first():
                db.add(
                    User(
                        email=email,
                        full_name=full_name,
                        hashed_password=get_password_hash("CanopyDemo!2026"),
                        role=role,
                        ward_scope=ward,
                    )
                )

        # Seed clearly labeled SIMULATED DEMO DATA if no dataset releases exist
        if db.query(DatasetRelease).count() == 0:
            release = DatasetRelease(
                name="Bengaluru Simulated Demo Trees",
                version="0.1.0-demo",
                provenance_type=DataProvenanceType.SIMULATED_DEMO,
                source_authority="SIMULATED DEMO DATA (Not Official Census)",
                source_date="2026-01-01",
                geographic_scope="Bengaluru, Karnataka (Demo)",
                source_format="seed",
                record_count=3,
                valid_count=3,
                duplicate_count=0,
                invalid_count=0,
                is_simulated=True,
                is_active=True,
            )
            db.add(release)
            db.flush()

            demo_trees = [
                {
                    "external_tree_id": "SIM-BLR-001",
                    "species_scientific": "Samanea saman",
                    "species_common": "Rain Tree",
                    "ward_name": "Shanthala Nagar",
                    "locality": "Cubbon Park Perimeter",
                    "latitude": 12.9763,
                    "longitude": 77.5929,
                    "height_m": 18.5,
                    "girth_cm": 240.0,
                    "health_status": "Good",
                },
                {
                    "external_tree_id": "SIM-BLR-002",
                    "species_scientific": "Pongamia pinnata",
                    "species_common": "Honge",
                    "ward_name": "Domlur",
                    "locality": "Indiranagar 100ft Rd",
                    "latitude": 12.9719,
                    "longitude": 77.6412,
                    "height_m": 11.2,
                    "girth_cm": 115.0,
                    "health_status": "Moderate",
                },
                {
                    "external_tree_id": "SIM-BLR-003",
                    "species_scientific": "Tabebuia rosea",
                    "species_common": "Pink Trumpet",
                    "ward_name": "Jayanagar",
                    "locality": "Jayanagar 4th Block",
                    "latitude": 12.9250,
                    "longitude": 77.5838,
                    "height_m": 9.8,
                    "girth_cm": 88.0,
                    "health_status": "Good",
                },
            ]
            for t in demo_trees:
                tree = Tree(
                    dataset_release_id=release.id,
                    provenance_type=DataProvenanceType.SIMULATED_DEMO,
                    is_simulated=True,
                    **t,
                )
                db.add(tree)
                db.flush()
                db.add(
                    TreeSnapshot(
                        tree_id=tree.id,
                        dataset_release_id=release.id,
                        source_feature_id=tree.external_tree_id,
                        parsed_attributes={**t, "provenance_type": DataProvenanceType.SIMULATED_DEMO.value},
                    )
                )

        db.commit()
        print("Database initialized successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
