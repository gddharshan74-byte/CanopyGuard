# Data Catalogue and Provenance — CanopyGuard

## 1. Purpose

This document is the source-of-truth catalogue for all external and field data. No data is loaded into the application until its source, release, licence, schema, spatial resolution, date coverage and limitations are recorded.

## 2. Data classes

- `official_source`: directly published by a government/public authority.
- `derived`: calculated from one or more identified source datasets.
- `citizen_submitted`: submitted by a resident through CanopyGuard.
- `field_observed`: collected by the project/authorised field team.
- `research_reference`: published research/reference data, not operational census data.
- `simulated_demo`: generated strictly for tests or demonstrations.

Never blend these categories without displaying provenance.

## 3. Source register

| Dataset | Starting source | Use | Main caution |
|---|---|---|---|
| Bengaluru Tree Census | https://data.opencity.in/dataset/bengaluru-tree-census-data | Primary spatial inventory | Dated snapshot; inspect actual ZIP schema and licence |
| Bengaluru Urban Forest Manual 2025 | https://apps.bbmpgov.in/bcap/PDF/Forest%20Manual%20-%20English%20pdf%2001072025.pdf | Local inventory and professional risk/maintenance method | Manual is guidance; do not infer absent census fields |
| GBA ward boundaries | OpenCity / GBA catalogue | Locality aggregation | Check date, boundary version and geographic scope |
| BBMP/GBA parks | OpenCity/official source if available | Green-space area/access | Verify licence and public access status |
| Sentinel-2 L2A | https://dataspace.copernicus.eu/ | Vegetation/land-cover proxy | Pixel mixing, clouds, dates; not tree-health diagnosis |
| Landsat Collection 2 ST | https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature | Land-surface temperature | Not air temperature; thermal resolution/product date matter |
| CPCB air quality | https://airquality.cpcb.gov.in/ | Pollutant observations | Station coverage, timestamp, averaging, operating status |
| Bengaluru historical AQI archive | https://data.opencity.in/dataset/bengaluru-hourly-air-quality-reports | Historical station observations | Historical data; verify units and completeness |
| KSNDMC rainfall | https://data.opencity.in/dataset/bengaluru-urban-annual-rainfall-taluks-and-hoblis | Historical rainfall | Aggregation scale is not street-level |
| ERA5-Land | https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land | Broad climate context | Reanalysis grid not street-level observations |
| WorldPop | https://hub.worldpop.org/ | Gridded population estimates | Modelled estimate; label year/resolution/method |
| GHSL | https://human-settlement.emergency.copernicus.eu/ | Population/built-up context | Modelled/satellite-derived; not a current census count |
| OpenStreetMap | https://www.openstreetmap.org/ | Roads/buildings/paths/parks where mapped | ODbL attribution; does not prove land ownership |
| GBIF | https://www.gbif.org/ | Taxonomy/occurrence support | Not official municipal tree census; verify identification/licence |
| iNaturalist | https://www.inaturalist.org/ | Citizen biodiversity observations | Not an official tree inventory; preserve observer/quality/licence |
| Field survey | CanopyGuard field forms | Current local evidence | Must record observer, date, GPS accuracy, method and verification |

## 4. Extraction procedure

### 4.1 Tree Census archive

1. Download the July 2026 ZIP from the dataset catalogue.
2. Preserve it byte-for-byte under `data/raw/ksrsac/2026-07/`.
3. Calculate SHA-256 hash.
4. Save retrieval URL, retrieval timestamp, visible publisher/distributor details and licence metadata.
5. List archive entries without changing them.
6. Identify KML/KMZ/GeoJSON/shapefile/CSV or other formats.
7. Parse to an interim geospatial representation.
8. Record each layer's CRS, feature count, field schema, geometry types, coordinate bounds and null counts.
9. Validate geometry and coordinate range.
10. Identify duplicate source IDs, but do not merge without a documented matching rule.
11. Generate an import report and human review of sample features.
12. Import an approved release into PostGIS as a versioned snapshot.

### 4.2 Satellite

For each scene store product ID, provider, acquisition date, processing level, tile/scene, CRS, native band resolution, cloud percentage, mask method and processing code version. Use consistent seasons/windows for comparisons. Record whether an output is NDVI, vegetation fraction or a canopy classification. Never label a 10 m vegetation pixel as one individual tree.

### 4.3 Air quality

Record station ID, station coordinates, monitoring agency, pollutant, unit, averaging interval, timestamp/time zone, valid/invalid flag and source. Do not average unlike averaging intervals or mix AQI with pollutant concentrations. Display station distance and data age. Do not create street-level interpolated values without a validated method and local ground truth.

### 4.4 Population

Record source/model, year, pixel resolution, country/administrative boundary, unit, download date and whether the value represents count, density or probability. Use area-weighted aggregation when clipping grids to a locality polygon. Do not label WorldPop/GHSL estimates as official current ward population.

### 4.5 OpenStreetMap

Record extract date, query, Overpass endpoint/provider, OSM attribution, ODbL notice and tags used. Validate features in a sample area. OSM features cannot confirm ownership, public access, underground utilities or permission to plant.

### 4.6 Field survey

Use a consistent form and measurement method. Record tree match confidence, inspector identity/role, observation date/time, GPS accuracy, image reference, measurement unit, method version, consent where required and verification status.

## 5. Dataset release manifest

Minimum fields:

```json
{
  "dataset_id": "ksrsac_bengaluru_tree_census",
  "release_label": "2026-07",
  "publisher": "KSRSAC",
  "distributor": "OpenCity",
  "source_url": "https://data.opencity.in/dataset/bengaluru-tree-census-data",
  "retrieved_at": "<UTC timestamp>",
  "published_at": "<source date if available>",
  "original_filename": "<exact filename>",
  "sha256": "<hash>",
  "licence_name": "<exact metadata value>",
  "licence_url": "<if supplied>",
  "original_format": "<actual archive contents>",
  "crs": "<detected CRS>",
  "record_count": 0,
  "schema_profile": "<path to generated report>",
  "processing_version": "<git commit or release>",
  "limitations": []
}
```

Do not put fake values into a real manifest. Use placeholders only in documentation examples.

## 6. Data quality checks

- archive hash and file integrity.
- parser success and rejected-record count.
- field-level missingness.
- source ID uniqueness per release.
- geometry validity.
- latitude/longitude range.
- CRS known and transformed correctly.
- locality boundary version.
- date format/time zone.
- numeric units and plausible ranges.
- species names normalised without deleting original text.
- duplicate/matching confidence.
- licence and attribution review.

## 7. GreenPulse indicator dictionary

| Indicator | Definition | Required data | Caveat |
|---|---|---|---|
| Tree density | Count / locality area | Tree points, area | Inventory completeness matters |
| Canopy cover | Unique canopy area / locality area | Canopy polygons or validated classification | NDVI alone is vegetation proxy |
| Canopy per resident | Canopy area / population | Canopy + population grid | Population is often modelled/dated |
| Green space per resident | accessible public green area / population | validated park polygons/access | private land excluded |
| 500 m access | population cells within 500 m pedestrian route to green space | pedestrian network and public parks | straight-line buffer is only a proxy |
| Air-quality context | station observations by pollutant/time | validated station observations | not exact street-level air quality |
| Heat context | land-surface temperature by scene/date | Landsat product | not air temperature |
| NDVI | `(NIR - RED)/(NIR + RED)` | Sentinel-2 bands | mixed pixels and cloud masking |
| Species richness | number of verified species in defined sample | taxonomy/field/census | depends on sampling completeness |
| Shannon diversity | `-Σ p_i ln(p_i)` | verified species counts | compare only comparable sample frames |
| Planting deficit | target canopy minus existing canopy | explicit target and valid canopy | target must be policy or user-selected |
| Planting count | canopy deficit / adjusted expected mature crown | growth, survival, overlap and sites | scenario estimate, not guaranteed need |

## 8. Data retention and privacy

Store public source data separately from citizen personal data. Keep private contact details in a restricted table/field scope. Public tree records should not expose submitter identity. Define retention and deletion policies for reports, photos, logs and local offline data before public pilot.
