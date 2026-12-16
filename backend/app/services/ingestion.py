import csv
import hashlib
import io
import json
import zipfile
from typing import Any, Dict, List, Optional, Tuple
import xml.etree.ElementTree as ET

# Bengaluru metropolitan bounding box for coordinate sanity checks
BLR_LAT_MIN, BLR_LAT_MAX = 12.70, 13.25
BLR_LNG_MIN, BLR_LNG_MAX = 77.30, 77.90


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def is_valid_bengaluru_coord(lat: Optional[float], lng: Optional[float]) -> bool:
    if lat is None or lng is None:
        return False
    return (BLR_LAT_MIN <= lat <= BLR_LAT_MAX) and (BLR_LNG_MIN <= lng <= BLR_LNG_MAX)


def _normalize_record(raw: Dict[str, Any]) -> Dict[str, Any]:
    """Map heterogeneous KSRSAC/BBMP/citizen column names to canonical tree fields."""
    lowered = {str(k).strip().lower(): v for k, v in raw.items()}

    def pick(*keys: str) -> Optional[Any]:
        for k in keys:
            if k in lowered and lowered[k] not in (None, "", "null", "NA"):
                return lowered[k]
        return None

    def to_float(val: Any) -> Optional[float]:
        try:
            return float(val) if val is not None else None
        except (TypeError, ValueError):
            return None

    lat = to_float(pick("latitude", "lat", "y", "tree_lat"))
    lng = to_float(pick("longitude", "lng", "lon", "long", "x", "tree_lon", "tree_lng"))

    return {
        "external_tree_id": str(pick("tree_id", "id", "objectid", "fid", "census_id") or "") or None,
        "species_scientific": pick("species_scientific", "botanical_name", "scientific_name", "species"),
        "species_common": pick("species_common", "common_name", "vernacular_name", "local_name"),
        "ward_name": pick("ward_name", "ward", "ward_no", "bbmp_ward"),
        "locality": pick("locality", "area", "zone", "neighbourhood"),
        "road_or_park": pick("road_or_park", "road_name", "street", "park_name", "location"),
        "latitude": lat,
        "longitude": lng,
        "height_m": to_float(pick("height_m", "height", "tree_height")),
        "girth_cm": to_float(pick("girth_cm", "girth", "gbh", "dbh_cm")),
        "canopy_diameter_m": to_float(pick("canopy_diameter_m", "canopy_m", "crown_width")),
        "health_status": pick("health_status", "condition", "status"),
        "raw_attributes": raw,
    }


def parse_csv_bytes(data: bytes) -> List[Dict[str, Any]]:
    text = data.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    return [_normalize_record(dict(row)) for row in reader]


def parse_geojson_bytes(data: bytes) -> List[Dict[str, Any]]:
    payload = json.loads(data.decode("utf-8"))
    features = payload.get("features", [])
    records: List[Dict[str, Any]] = []
    for feat in features:
        props = dict(feat.get("properties") or {})
        geom = feat.get("geometry") or {}
        coords = geom.get("coordinates") or []
        if geom.get("type") == "Point" and len(coords) >= 2:
            props.setdefault("longitude", coords[0])
            props.setdefault("latitude", coords[1])
        records.append(_normalize_record(props))
    return records


def parse_kml_bytes(data: bytes) -> List[Dict[str, Any]]:
    root = ET.fromstring(data)
    ns = {"kml": "http://www.opengis.net/kml/2.2"}
    records: List[Dict[str, Any]] = []
    placemarks = root.findall(".//kml:Placemark", ns) or root.findall(".//Placemark")
    for pm in placemarks:
        props: Dict[str, Any] = {}
        name_el = pm.find("kml:name", ns) or pm.find("name")
        if name_el is not None and name_el.text:
            props["tree_id"] = name_el.text.strip()
        for simple in pm.findall(".//kml:SimpleData", ns) or pm.findall(".//SimpleData"):
            key = simple.attrib.get("name")
            if key and simple.text:
                props[key] = simple.text.strip()
        coords_el = pm.find(".//kml:Point/kml:coordinates", ns) or pm.find(".//Point/coordinates")
        if coords_el is not None and coords_el.text:
            parts = coords_el.text.strip().split(",")
            if len(parts) >= 2:
                props["longitude"] = parts[0]
                props["latitude"] = parts[1]
        records.append(_normalize_record(props))
    return records


def parse_tree_dataset(filename: str, data: bytes) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Parse CSV, GeoJSON, KML, KMZ, or ZIP into normalized tree records + extraction manifest.
    """
    lower = filename.lower()
    manifest: Dict[str, Any] = {"filename": filename, "files_extracted": []}
    records: List[Dict[str, Any]] = []

    if lower.endswith(".csv"):
        manifest["files_extracted"].append(filename)
        records = parse_csv_bytes(data)
    elif lower.endswith(".geojson") or lower.endswith(".json"):
        manifest["files_extracted"].append(filename)
        records = parse_geojson_bytes(data)
    elif lower.endswith(".kml"):
        manifest["files_extracted"].append(filename)
        records = parse_kml_bytes(data)
    elif lower.endswith(".kmz") or lower.endswith(".zip"):
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            for member in zf.namelist():
                if member.endswith("/"):
                    continue
                m_lower = member.lower()
                raw_member = zf.read(member)
                if m_lower.endswith(".csv"):
                    manifest["files_extracted"].append(member)
                    records.extend(parse_csv_bytes(raw_member))
                elif m_lower.endswith(".geojson") or m_lower.endswith(".json"):
                    manifest["files_extracted"].append(member)
                    records.extend(parse_geojson_bytes(raw_member))
                elif m_lower.endswith(".kml"):
                    manifest["files_extracted"].append(member)
                    records.extend(parse_kml_bytes(raw_member))
    else:
        raise ValueError(f"Unsupported dataset format for {filename}")

    return records, manifest


def validate_and_deduplicate(records: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], int, int, List[str]]:
    """Validate coordinates and deduplicate by external_tree_id or rounded lat/lng."""
    valid: List[Dict[str, Any]] = []
    seen_keys = set()
    duplicates = 0
    invalid = 0
    fields_found = set()

    for rec in records:
        for k, v in rec.items():
            if k != "raw_attributes" and v is not None:
                fields_found.add(k)
        if not is_valid_bengaluru_coord(rec.get("latitude"), rec.get("longitude")):
            invalid += 1
            continue
        dedup_key = (
            rec["external_tree_id"]
            if rec.get("external_tree_id")
            else f"{round(rec['latitude'], 6)}:{round(rec['longitude'], 6)}"
        )
        if dedup_key in seen_keys:
            duplicates += 1
            continue
        seen_keys.add(dedup_key)
        valid.append(rec)

    return valid, duplicates, invalid, sorted(fields_found)
