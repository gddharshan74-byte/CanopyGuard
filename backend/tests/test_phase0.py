import json
from app.services.ingestion import (
    compute_sha256,
    is_valid_bengaluru_coord,
    parse_tree_dataset,
    validate_and_deduplicate,
)
from app.services.risk import calculate_bengaluru_tree_risk


def test_bengaluru_coord_validation():
    # Cubbon Park, Bengaluru
    assert is_valid_bengaluru_coord(12.9763, 77.5929) is True
    # Outside Bengaluru (e.g., Delhi)
    assert is_valid_bengaluru_coord(28.6139, 77.2090) is False
    assert is_valid_bengaluru_coord(None, 77.59) is False


def test_geojson_ingestion_and_dedup():
    geojson_bytes = json.dumps(
        {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [77.5929, 12.9763]},
                    "properties": {"tree_id": "BLR-001", "common_name": "Rain Tree", "ward": "Shanthala Nagar"},
                },
                {
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [77.5929, 12.9763]},
                    "properties": {"tree_id": "BLR-001", "common_name": "Rain Tree", "ward": "Shanthala Nagar"},
                },
                {
                    "type": "Feature",
                    "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
                    "properties": {"tree_id": "BAD-COORD"},
                },
            ],
        }
    ).encode("utf-8")

    sha = compute_sha256(geojson_bytes)
    assert len(sha) == 64

    records, manifest = parse_tree_dataset("sample.geojson", geojson_bytes)
    assert len(records) == 3
    assert manifest["files_extracted"] == ["sample.geojson"]

    valid, duplicates, invalid, fields = validate_and_deduplicate(records)
    assert len(valid) == 1
    assert duplicates == 1
    assert invalid == 1
    assert "species_common" in fields


def test_bengaluru_risk_calculator():
    likelihood, severity, target, composite, tier, action, breakdown = calculate_bengaluru_tree_risk(
        trunk_condition="severe_structural_defect",
        root_zone_condition="heaving_or_exposed",
        canopy_dieback_pct=50.0,
        lean_angle_deg=30.0,
        pest_or_disease_signs=True,
        target_occupancy="critical_corridor",
    )
    assert composite >= 20
    assert tier == "critical"
    assert "Immediate" in action
    assert breakdown["pest_modifier"] == 2
