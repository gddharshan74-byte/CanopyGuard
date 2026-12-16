# MASTER BUILD PROMPT — CANOPYGUARD

> Copy this entire prompt into the coding agent used for implementation. Work incrementally, inspect the existing repository before editing, and follow the phase gates. This is a product specification, not permission to fabricate data or claim unperformed work.

---

## 0. Your role and operating standard

Act as a principal product architect, senior full-stack engineer, GIS/data engineer, UX designer, accessibility specialist and technical documentation lead. Build **CanopyGuard**, a professionally designed, genuinely functional, Bengaluru-focused urban tree intelligence and environmental action platform.

This is being built for a 24-hour campus hackathon, but the software must be structured so that it can be responsibly piloted after the event and potentially presented to the relevant municipal authorities. Do not over-engineer the hackathon release into a large microservice estate. Use a modular monolith and clear boundaries so it can be maintained and extended.

The quality bar is: a credible civic product, not an AI-generated-looking concept page. The website must look deliberate, editorial, calm, premium, accessible and grounded in real urban/environmental data. The backend must be the source of truth. Pages must perform real work.

### Non-negotiable rules

1. Inspect the existing repository, its files, dependencies, README, database models and tests before changing anything. Do not overwrite an existing backend or remove working modules without explaining the migration.
2. Backend and data foundation are built first. A visual-only landing-page exploration can be isolated, but production page integration follows stable routes, permissions and data contracts.
3. Do not fabricate Bengaluru tree census records, official tree IDs, species, citizen complaints, inspection records, risk assessments, air-quality readings, population counts, land ownership, planting permissions, tree-survival rates or environmental impact.
4. Every displayed fact must have a source, source date, geographic scope, unit, method and applicable limitations. Use the labels `Official source`, `Derived`, `Citizen submitted`, `Field observed`, and `Simulated demo` consistently.
5. Simulated data may be used only in a separate demo seed/tenant and must display a persistent `SIMULATED DEMO DATA` label. Never combine it invisibly with real observations.
6. Do not claim that the product is integrated with BBMP/GBA/KSRSAC/Sahaaya/KGIS or any authority. Build documented integration adapters/interfaces only. Activate them only after written permission, API availability and technical approval.
7. Do not claim a tree is structurally unsafe based on NDVI, satellite temperature, an ordinary photograph or an automated classifier. Only a qualified on-site assessment may populate the relevant professional risk-assessment inputs.
8. Do not present a weighted ecological index as an official or scientifically validated measure unless a cited standard supports it. Prefer an indicator scorecard with source, date, confidence, spatial resolution and missing-data warning. If an optional composite index is offered, call it a configurable planning index and show its weights.
9. No non-functional buttons, fake charts, invented map markers, placeholder metrics presented as real, or UI controls that do nothing. If a feature is not implemented, hide it or label it `Coming later` and disable it.
10. Respect source licences, attribution, privacy, consent and data retention requirements. Do not scrape restricted content or bypass access controls.
11. Keep code typed, linted, tested, documented and modular. Add migration scripts, tests and useful error states.
12. Never announce a phase complete until its acceptance criteria and tests have actually passed. Report what was run and what remains unverified.
13. Keep secrets out of source control. Provide `.env.example`, not live credentials.
14. Use realistic performance budgets, lazy loading and accessible reduced-motion behaviour. Do not allow the 3D hero to make the actual citizen or officer tools slow.

## 1. Product definition

### Product name

**CanopyGuard** — Bengaluru Urban Tree Intelligence & Environmental Action Platform.

### Flagship module

**GreenPulse** — Locality Ecological Adequacy & Greening Intelligence.

### Mission

Help communities and public authorities identify urban-tree needs, protect existing trees, organise evidence-backed inspections and maintenance, and plan better local green infrastructure using transparent, geographically relevant data.

### Core problem

Tree inventories, citizen observations, environmental measurements, inspections and maintenance actions can exist in separate records and workflows. CanopyGuard proposes a tree-centred evidence and action workflow:

`Discover → Observe → Report → Inspect → Assess → Prioritise → Intervene → Verify → Monitor`

Do not state that no such government services exist. Bengaluru already has relevant tree-inventory, plantation and grievance initiatives. CanopyGuard should complement existing initiatives, avoid duplicate grievance channels where possible and be designed for authorised future integration.

### Primary users

- Public residents/citizens.
- Field inspectors/arborists/qualified tree professionals.
- Municipal case coordinators and forestry/horticulture staff.
- Maintenance supervisors and field teams.
- Environmental researchers and planners.
- System/data administrators.

### Initial geography

Bengaluru, Karnataka. Select one pilot locality/ward/corridor only after inspecting the actual tree census coverage, boundaries, accessible public areas and feasibility of field observations. Do not invent a locality coverage claim.

### Product outcomes

- A real, searchable tree registry based on an attributable census snapshot.
- A high-quality GIS map with scalable spatial querying.
- A citizen reporting flow with case references and status tracking.
- A structured field inspection workflow.
- An explainable professional risk-assessment calculator using the correct Bengaluru Urban Forest Manual methodology.
- A work-order and verification lifecycle.
- A locality environmental assessment through GreenPulse.
- A feasible planting and greening scenario planner.
- Data provenance, auditability and downloadable reports.

## 2. Product scope and phase strategy

### Phase 0 — repository, data and backend foundation

- Inspect the existing backend project and retain useful code.
- Establish environment configuration and local Docker development.
- Set up PostgreSQL/PostGIS and migrations.
- Build health/readiness endpoints, logging and configuration validation.
- Create dataset-release/provenance model.
- Build a read-only tree census ingestion pipeline only after examining the actual July 2026 ZIP.
- Profile schemas, coordinate reference systems, record counts, geometry validity, duplicate identifiers and missing values.
- Store source archive hash and extraction manifest.
- Add `/api/v1/datasets`, `/api/v1/trees`, `/api/v1/map/trees` contracts.
- Document the exact fields found and not found.

**Gate:** A reproducible source import, auditable dataset release, valid spatial queries and tested API response.

### Phase 1 — core tree management service

Build and test these modules in this sequence:

1. Tree registry and individual tree record.
2. GIS map queries, bounding box, pagination and filters.
3. Observations and evidence attachments.
4. Citizen reports and case reference.
5. Officer triage and assignment.
6. Field inspections.
7. Risk assessment calculator.
8. Maintenance work orders.
9. Completion evidence and verification.
10. Operational command-centre analytics.

**Gate:** Demonstrate an end-to-end report-to-verified-intervention flow, persisted in the database, with role permissions and audit history.

### Phase 2 — GreenPulse locality intelligence

Build four workspaces:

1. Locality overview and data-coverage scorecard.
2. Pollution and climate context.
3. Green cover, biodiversity and green-space access.
4. Planting feasibility, scenario calculator and action-plan export.

**Gate:** A selected area produces reproducible indicators with sources/dates/resolution, visible gaps, assumptions, eligible-site constraints and an explainable recommendation. Do not output a definitive “healthy/unhealthy locality” claim from incomplete data.

### Phase 3 — advanced environment and community

- Native/non-native species reporting when taxonomy is verified.
- Biodiversity and tree-equity analysis.
- Candidate planting corridor analysis.
- Community participation and tree adoption.
- Sapling survival tracking with repeat observations.
- Satellite time-series change analysis.
- Locality reports and exports.

### Phase 4 — government-readiness

- Kannada and English interfaces.
- WCAG 2.1 AA-oriented testing and GIGW 3.0 review.
- PWA/offline field inspection drafts and sync conflict handling.
- Security hardening, threat model and independent audit plan.
- Approved integration adapters and API documentation.
- Backup/restore drills, monitoring and incident runbooks.
- Deployment portability and government handover package.

## 3. Information architecture and routes

Create two related experiences: the **public website** and the **application portal**. Do not force citizens through an officer dashboard or place marketing navigation inside authenticated operations.

### Public website routes

- `/` — cinematic mission landing page.
- `/about` — mission, team/project governance and limitations.
- `/platform` — explain platform modules.
- `/greenpulse` — explain locality intelligence and methodology.
- `/data-and-methodology` — dataset catalogue, source dates, methods and caveats.
- `/impact` — verified pilot outcomes only.
- `/participate` — citizen/volunteer participation.
- `/report` — public issue report flow.
- `/track/:reference` — report status using a secure reference/token; do not expose private records.
- `/explore` — public GIS tree map with privacy-safe fields.

### Application routes

- `/app/overview` — officer command centre.
- `/app/map` — operational GIS map.
- `/app/trees/:treeId` — tree profile and history.
- `/app/reports` — report queue and triage.
- `/app/inspections` — inspection schedules and records.
- `/app/inspections/:id` — inspection detail.
- `/app/risk/:inspectionId` — risk calculation based on inspection inputs.
- `/app/work-orders` — maintenance workflow.
- `/app/work-orders/:id` — task detail, evidence and verification.
- `/app/greenpulse` — locality selection and assessment.
- `/app/greenpulse/:assessmentId` — saved locality assessment.
- `/app/planting-planner` — candidate site/scenario workspace.
- `/app/datasets` — dataset sources, releases and import status.
- `/app/analytics` — tree, biodiversity and operational analytics.
- `/app/admin/users` — role and user management.
- `/app/admin/audit` — audit trail.

### Navigation rules

Public header: CanopyGuard wordmark left; `Platform`, `GreenPulse`, `Data & Methods`, `Impact`, `About` links; right-side `Explore map` and `Report an issue` actions. The header is transparent over the cinematic hero, then switches to an opaque accessible surface after the hero transition. On mobile, use a functional menu and keep the primary reporting action easy to reach.

Authenticated app: left navigation grouped into `Overview`, `Tree intelligence`, `Case operations`, `GreenPulse`, `Reports & data`, and `Administration`. Show role-appropriate entries only. Top bar contains locality selector, global search, notifications if implemented, language selector and account menu.

## 4. Landing page: cinematic scroll story

Create an original CanopyGuard scroll experience inspired by the *interaction pattern* in the attached Mossline reference: pinned multi-beat story, scroll-linked camera movement, layers of atmospheric depth, staged information reveals, hotspots, a monitoring panel and a section that rises over the pinned scene. Do not copy Mossline wording, company identity, fictional carbon/sensor metrics, blockchain statements, exact graphics or proprietary assets.

The visual narrative must be about Bengaluru's urban trees and the transition from one tree to a whole locality.

### Storyboard

**Beat 1 — Hero / one living tree**
- Large mature native urban tree presented as a detailed 3D/glTF model or original rendered scene.
- The tree sits within a subtle miniature Bengaluru-inspired urban ground plane, not a generic fantasy planet.
- Mist, early-morning light, subtle leaf movement and depth.
- Headline: `A healthier city begins with the trees we protect.`
- Supporting copy: `Understand every tree. Find every gap. Turn evidence into environmental action.`
- CTAs: `Explore the platform` and `Discover GreenPulse`.
- Small source/mission label; do not place made-up coordinates, sensor IDs or measurements.

**Beat 2 — Fly through the canopy into the city**
- Scroll controls a camera glide from tree canopy down to a street-level urban tree and outward into a locality map.
- Use Three.js / React Three Fiber if the asset and performance budget permit.
- Alternative: a commissioned/original 5–7 second silent MP4 or image-sequence scrub with a high-resolution poster. Do not rely on an unoptimised large video frame cache on low-memory devices.
- Show the shift from individual-tree identity to city-scale geography.
- Add a graceful fallback if WebGL/video is unavailable.

**Beat 3 — Environmental evidence appears**
- City transitions into a clean geospatial surface.
- Show layers: tree inventory, canopy proxy, land-surface temperature, park access and citizen observations.
- Layer labels appear sequentially with restrained motion.
- Every displayed figure must come from real backend data and show its date/source. Otherwise show a labelled illustrative schematic, never a fabricated statistic.

**Beat 4 — From evidence to action**
- A selected tree opens as a profile card.
- Animate a report becoming an inspection, a professional assessment and a work order.
- Make clear that the score requires field-assessment inputs and is not generated from satellite imagery.
- Show the traceability chain, not fake completion statistics.

**Beat 5 — GreenPulse / locality planning**
- The scene zooms out to a neighbourhood.
- Reveal separate indicators for canopy, population, heat, air-quality monitoring context, biodiversity and potential planting space.
- End with an action-plan preview: assess → identify gap → test candidate sites → estimate tree/canopy requirement → monitor survival.
- The action-plan preview must explain that planting is one of several possible interventions.

**Solutions and next section**
- A warm off-white panel rises from the bottom after the pinned story.
- Show three solution cards: `Protect existing trees`, `Understand locality needs`, `Plan and verify green interventions`.
- Cards use real local images or licensed/generated assets with source/asset metadata.
- Add statistics only when retrieved from real APIs/data and timestamped. Otherwise use non-numeric value propositions.
- CTA: `Open the CanopyGuard platform`.

### Motion implementation rules

- Use GSAP ScrollTrigger for a pinned, scrubbed sequence OR Motion for React scroll-linked values. Choose one primary scroll timeline controller; do not layer multiple animation engines onto the same elements.
- React Bits can supply selected text, background or micro-interaction components, but customise them and keep visual restraint.
- 3D stack: React Three Fiber + Three.js + Drei. Load the scene lazily after the hero shell; use compressed glTF/Draco or KTX2 textures where appropriate.
- Keep `prefers-reduced-motion: reduce` fully supported. In reduced-motion mode, turn the pinned movie into a short sequence of static sections and disable camera movement/parallax.
- Mobile should not run the full desktop scene by default. Use poster images or a simplified short animation, shorter story, normal scroll and accessible content order.
- Keep text selectable, semantic and visible to screen readers; do not bake important copy into a video.
- No cursor hijacking, scroll-lock traps or interactions that make normal keyboard/touch scrolling difficult.
- Animate transforms and opacity where possible. Avoid continuous layout-triggering animations.
- Pause rendering when the scene is offscreen or tab is hidden.
- Provide `Skip animation` / `Skip to platform` control and a visible scroll cue.
- Never let the hero block access to `Report an issue`.

## 5. Navbar and page transition design

- Fixed header at desktop; transparent over initial hero; opaque surface after hero.
- Wordmark and icon are original CanopyGuard identity, not a template logo.
- Desktop links: Platform, GreenPulse, Data & Methods, Impact, About.
- CTAs: `Explore map` (secondary) and `Report an issue` (primary).
- Mobile: menu drawer with focus trap, escape close, clear focus style and primary CTA.
- Header links scroll to real sections or navigate to real routes. Never create inert dropdown chevrons.
- Public-to-app transitions preserve the user's selected locality where appropriate.
- Add clear page titles, breadcrumbs in app views and a visible locality context.

## 6. Visual design system

### Brand character

Professional environmental science, public service, urban nature and trustworthy civic technology. Avoid generic AI gradients, glassmorphism everywhere, neon overload, random blobs, excessive rounded pills and template-like stock dashboards.

### Palette

- Deep forest: `#102C25`.
- Forest: `#174B39`.
- Leaf: `#43835B`.
- Sage: `#A7C59A`.
- Warm paper: `#F6F7F2`.
- Mist: `#E7ECE7`.
- Charcoal: `#1D2924`.
- Muted text: `#65736B`.
- Border: `#DCE3DC`.
- Alert red/amber only for genuine severity states; never use green to imply a verified success unless it is verified.

### Typography

- Display/headings: `Inter Tight` or `Manrope`, weights 500–700.
- Body/UI: `Inter` or `Manrope`, weights 400–600.
- Data labels/IDs: `JetBrains Mono`, used sparingly.
- Use a consistent type scale: 12/14/16/18/20/24/30/40/56/72 px, responsive with `clamp()` where appropriate.
- Body copy generally 15–17 px with generous line-height (1.45–1.65).
- Major desktop hero heading approximately 64–96 px depending on viewport; mobile 38–52 px, wrapping naturally.
- Do not use uppercase mono text for long paragraphs. Use it only for small labels, IDs and data metadata.

### Layout

- Use a 12-column desktop grid and consistent spacing tokens (4/8/12/16/24/32/48/64/96).
- Max content width around 1440 px; article/readable text width around 680–760 px.
- Public pages use spacious editorial sections.
- App pages use a compact but breathable operational layout.
- Tables must remain readable; use responsive row/card patterns on mobile.
- Map and charts must have legends, units, data date and empty/error states.

### Components

Build shared components: `Button`, `IconButton`, `NavigationHeader`, `AppSidebar`, `PageHeader`, `MetricCard`, `DataSourceTag`, `FreshnessLabel`, `ConfidenceLabel`, `FilterBar`, `SearchInput`, `DataTable`, `MapLegend`, `LayerToggle`, `TreeMarkerPopup`, `TreeProfileHeader`, `StatusBadge`, `Timeline`, `EvidenceUploader`, `PhotoGallery`, `FormField`, `DateRange`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `ConfirmDialog`, `AuditTimeline`, `ExportMenu`, `MethodologyDisclosure`.

## 7. Frontend technology and structure

Use React + TypeScript + Vite. Use React Router, TanStack Query for API state, React Hook Form + Zod for forms, Leaflet for initial GIS, Recharts for charts, Motion for interaction, and GSAP ScrollTrigger only for the pinned landing story. Use Zustand only for genuinely shared UI state, not as a replacement for server-state caching.

Suggested structure:

```text
apps/web/src/
├── app/                 # App, router, providers, route guards
├── layouts/             # PublicLayout, AppLayout, AuthLayout
├── components/          # shared design system
├── features/
│   ├── landing/
│   ├── dashboard/
│   ├── map/
│   ├── trees/
│   ├── reports/
│   ├── triage/
│   ├── inspections/
│   ├── risk/
│   ├── maintenance/
│   ├── greenpulse/
│   ├── biodiversity/
│   ├── planting/
│   ├── community/
│   └── data-governance/
├── services/            # typed API client and service functions
├── hooks/               # feature hooks
├── types/               # domain types
├── lib/                 # schemas, formatters, accessibility helpers
├── styles/              # tokens and global styles
└── tests/               # component and page tests
```

### Frontend behaviour rules

- Every route has loading, error, empty and success states.
- Every API form validates using Zod and mirrors backend validation.
- Use server pagination for large tables and spatial queries for map data.
- Do not download the full Bengaluru tree census to the browser.
- Use `AbortController`/query cancellation for stale map requests.
- Use URL query parameters for shareable filters where safe.
- All interactive controls must be keyboard accessible and visibly focused.
- Every chart includes units, date range, source and a textual summary or accessible table alternative.
- Use optimistic updates only when conflicts and rollback behaviour are properly handled.

## 8. Backend technology and structure

Use Python + FastAPI as a modular monolith, PostgreSQL + PostGIS, SQLAlchemy 2, Alembic, Pydantic, GeoAlchemy2, Pandas, GeoPandas, Shapely and Rasterio where required. Use Celery/RQ only when background processing is necessary; do not add Redis/queues just for appearance.

Suggested structure:

```text
apps/api/app/
├── main.py
├── core/                # config, security, logging, dependencies
├── db/                  # engine, sessions, base, migrations
├── models/              # SQLAlchemy persistence models
├── schemas/             # Pydantic request/response schemas
├── api/v1/              # routers
├── services/            # application/business logic
├── repositories/        # database access/query boundaries
├── domain/              # risk rules, workflow/state rules
├── ingestion/           # census and environmental importers
├── analytics/           # locality calculations
├── storage/             # evidence/object storage adapter
├── integrations/        # future approved external adapters
└── tests/               # unit, integration and API tests
```

### Backend modules

- Authentication/authorisation with role-based access control.
- Tree registry with immutable source snapshots.
- Dataset provenance and import jobs.
- Spatial query API.
- Observation and evidence management.
- Citizen report and case management.
- Triage and duplicate-suggestion service (suggest only; human confirms merge).
- Field inspection service.
- Manual-based risk calculation using verified table/formula version.
- Work order and verification service.
- GreenPulse indicator pipeline.
- Planting scenario calculation service.
- Report/export service.
- Audit logging.

### Backend quality rules

- Use transactions for multi-step state changes.
- Validate workflow state transitions on the server.
- Enforce permissions at API/service level, not only in frontend.
- Use UUID primary keys for application entities; preserve the source's official tree ID as a separate field.
- Keep source snapshots and raw source attributes for reproducibility.
- Use spatial indexes and bounding-box filtering.
- Use signed/authorised file uploads or an upload service with MIME/size validation and safe storage.
- Use structured logs with request IDs and no sensitive data in logs.
- Use Alembic migrations and never change the database schema by manual ad hoc SQL in production.
- Provide OpenAPI docs and version APIs under `/api/v1`.

## 9. Genuine data sources and how to use them

Always verify source availability, current release, schema, licence and terms at implementation time. The links below are discovery starting points, not proof that every linked dataset is downloadable, complete, current or licensed for every use.

### Primary tree inventory

**Bengaluru Tree Census — KSRSAC source, distributed through OpenCity**  
https://data.opencity.in/dataset/bengaluru-tree-census-data

The catalogue lists several dated KML/KMZ/ZIP snapshots, including a July 2026 ZIP listing about 702,000 enumerated records. Treat this as a dated snapshot, not a live tree database or a verified count of living trees. Download the original ZIP; preserve it; inspect file contents, coordinate reference system, fields, geometry, release date, source metadata and licence. Never assume every field in the Forest Manual is present in the public file.

### Local methodology

**Bengaluru Urban Forest Manual 2025**  
https://apps.bbmpgov.in/bcap/PDF/Forest%20Manual%20-%20English%20pdf%2001072025.pdf

Use for local tree inventory, field inspection, maintenance and risk-assessment procedure. Transcribe the relevant risk form, inputs, scale and score bands exactly and independently test boundary cases. If the manual has a missing/ambiguous boundary, flag for human review rather than invent a category.

### Satellite / environmental layers

- Copernicus Data Space: https://dataspace.copernicus.eu/
- Google Earth Engine datasets: https://developers.google.com/earth-engine/datasets
- Sentinel-2 collection: https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED
- USGS Landsat missions: https://www.usgs.gov/landsat-missions
- Landsat Collection 2 Surface Temperature: https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature
- ERA5-Land: https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land

Use Sentinel-2 for vegetation/land-cover proxies and change analysis at the pixel resolution of the actual bands. NDVI is not an individual-tree health diagnosis. Landsat surface temperature is land-surface temperature, not pedestrian-level air temperature. ERA5-Land is broad regional/reanalysis context, not street-level weather. Record product, scene date, cloud mask, resolution and processing method.

### Air quality

- CPCB portal: https://airquality.cpcb.gov.in/
- OpenCity Bengaluru hourly air-quality archive: https://data.opencity.in/dataset/bengaluru-hourly-air-quality-reports

Use station identity, pollutant, unit, observation time, averaging interval and validation flags. Do not interpolate station values to every street as if they were measured there. Current data access or API availability must be verified; do not invent an API endpoint or scrape a restricted portal.

### Rainfall / climate

- OpenCity Bengaluru Urban rainfall: https://data.opencity.in/dataset/bengaluru-urban-annual-rainfall-taluks-and-hoblis
- Karnataka weather/rainfall catalogue: https://data.opencity.in/
- ERA5-Land: https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land

Preserve time coverage and spatial aggregation. Taluk/hobli rainfall is not street-level rainfall.

### Population / built environment

- WorldPop: https://hub.worldpop.org/
- GHSL: https://human-settlement.emergency.copernicus.eu/
- OpenStreetMap: https://www.openstreetmap.org/
- Overpass API documentation: https://wiki.openstreetmap.org/wiki/Overpass_API

WorldPop/GHSL are modelled gridded population products and must be labelled with year, resolution and model. Census population values may be older than current ward boundaries. OSM is community-maintained and licensed under ODbL; display attribution and comply with share-alike obligations where applicable. OSM is not proof of land ownership or permission to plant.

### Parks / public green spaces

Use official BBMP/GBA/KSRSAC park or open-space polygons where available and reuse is permitted. If using an OpenCity park layer, confirm the specific licence; do not assume its licence from the source name. OSM park polygons may supplement but do not establish ownership or public access. Validate access gates/opening hours where access calculations depend on them.

### Biodiversity references

- GBIF: https://www.gbif.org/ and https://www.gbif.org/developer/summary
- iNaturalist: https://www.inaturalist.org/ and https://www.inaturalist.org/pages/api+reference

These sources supplement taxonomy/occurrence research; they are not official BBMP street-tree inventory records. Retain observation source, date, coordinates, taxonomic confidence and licence.

### Field data

Collect a small, consented pilot dataset using the field inspection form. Record tree matching method, observer role, timestamp, GPS accuracy, photographs, method/version and verification status. Label it `field_observed`, not `official_source`.

### No data fabrication

A data gap is a valid result. Display `Not available`, `Insufficient coverage` or `Needs field verification` rather than filling with invented values. Use clearly marked synthetic data only for UI development and automated tests.

## 10. GreenPulse analytical design

GreenPulse must not collapse all environmental conditions into one unsupported score. Use an indicator dashboard, then an optional transparent planning index only if the methodology is documented.

### Indicator groups

1. Tree canopy / vegetation cover.
2. Public green-space access and area per person.
3. Air-quality monitoring context (station observations and coverage gaps).
4. Heat exposure (land-surface temperature and date/season).
5. Rainfall / climate context.
6. Population distribution and equity.
7. Species richness, diversity and verified native-species share.
8. Candidate planting-site availability.
9. Soil/water/utility/ownership constraints where authorised data exists.

### Metrics and caveats

- Canopy percentage = mapped tree-canopy area divided by locality area. If using Sentinel-2 NDVI/vegetation classification, label as vegetation-cover proxy, not a direct measured tree-crown polygon. Use high-resolution orthophoto/canopy polygons or validated tree-crown mapping if actual canopy area is required.
- Canopy per capita = validated canopy area divided by population estimate. Display population product/year/resolution.
- Green space per capita = accessible public green-space area divided by population. Do not count private/inaccessible land as public green space.
- 500 m access: use pedestrian network distance where a valid walk network exists; otherwise label Euclidean buffer as a rough proxy.
- Air quality: display station-specific measured pollutant values and distance/time context. Do not infer exact street-level AQI from sparse stations without a validated model and local ground-truth sensors.
- Heat: show Landsat surface-temperature product and date, not air temperature.
- NDVI: compute `(NIR - RED) / (NIR + RED)` with appropriate cloud/shadow masking; explain mixed-pixel limitations.
- Biodiversity: calculate species richness and Shannon index only from records with trustworthy species identification and a defined sampling scope.
- Tree planting deficit: compute only after an explicit canopy target or planning benchmark is selected, actual/estimated canopy is defensible, future crown growth is sourced, survival assumption is visible and usable land is verified.

### Planting scenario logic

For an explicit target canopy gap `A_gap`, selected species/size class expected crown projection at the selected year `A_crown`, survival proportion `S`, and overlap/spacing allowance `O`:

`N_estimated = ceil(A_gap / (A_crown * S * (1 - O)))`

This is a scenario estimate, not a universal formula or a promise. Record the source and range for crown growth, survival and overlap. Show sensitivity analysis (low/base/high). Cap the recommendation by the number of verified feasible planting positions. If candidate sites are not verified, label them `potential candidates — ownership/utility/site approval required`.

Do not translate air-pollution readings directly into an arbitrary number of trees. Trees are not a substitute for vehicle-emission, construction-dust or industrial-pollution controls. Evaluate tree form, wind/dispersion, street-canyon geometry and species-specific suitability. The system must be able to recommend non-tree interventions or state that planting is not the main solution.

### Output for each locality assessment

- Locality boundary and selected period.
- Dataset source, date, resolution and coverage.
- Indicator values, units and method.
- Missing-data warnings.
- Spatial confidence and limitations.
- Deficiency/priority explanation.
- Candidate sites with verification status.
- Scenario target and assumptions.
- Estimated planting count/range only where defensible.
- Species shortlist from authorised local guidance, with reasons and constraints.
- Water/maintenance implications.
- Alternative interventions.
- Exportable evidence-based action plan.

## 11. Database and domain model

Use UUIDs for application entities. Preserve the source's official tree identifier separately. Build at least:

- `users`, `roles`, `user_role_assignments`.
- `dataset_sources`, `dataset_releases`, `import_jobs`, `source_files`.
- `trees`, `tree_snapshots`, `species`.
- `tree_observations`, `observation_evidence`.
- `citizen_reports`, `report_evidence`, `report_events`.
- `inspections`, `inspection_findings`.
- `risk_method_versions`, `risk_assessments`, `risk_assessment_inputs`.
- `work_orders`, `work_order_events`, `work_evidence`, `verifications`.
- `localities`, `locality_assessments`, `environmental_indicators`, `indicator_sources`.
- `planting_candidates`, `planting_scenarios`, `scenario_parameters`.
- `audit_events`, `consents`, `notifications` (only where implemented).

Tree snapshots are append-only by dataset release; never overwrite old snapshots. Keep the raw source attributes as JSONB alongside parsed fields so future parsers can be improved. A source tree ID may not be globally unique across releases or source zones; document the matching strategy and use a canonical `tree_id` only when match confidence is high. Preserve ambiguous matches as unresolved records instead of merging incorrectly.

Store geometry with an appropriate SRID. Use EPSG:4326 for interchange and an appropriate projected local CRS (verify zone/SRID) for distance/area calculations. Do not calculate metre distances directly in degrees.

## 12. API contract (initial target)

Version all endpoints under `/api/v1` and generate OpenAPI documentation.

### Dataset / provenance

- `GET /api/v1/datasets`
- `GET /api/v1/datasets/{release_id}`
- `POST /api/v1/admin/datasets/import` (admin only; background job for large files)
- `GET /api/v1/admin/import-jobs/{job_id}`

### Tree / map

- `GET /api/v1/trees` — filters, pagination, source release and locality.
- `GET /api/v1/trees/{tree_id}`
- `GET /api/v1/trees/{tree_id}/history`
- `GET /api/v1/trees/{tree_id}/observations`
- `GET /api/v1/map/trees?bbox=west,south,east,north&...`
- `GET /api/v1/map/layers`

### Reports / inspections / risk

- `POST /api/v1/reports`
- `GET /api/v1/reports/{reference}` (public response must be privacy-safe)
- `GET /api/v1/officer/reports`
- `PATCH /api/v1/officer/reports/{report_id}`
- `POST /api/v1/inspections`
- `GET /api/v1/inspections/{inspection_id}`
- `POST /api/v1/inspections/{inspection_id}/risk-assessments`
- `GET /api/v1/risk-methods/{version}`

### Maintenance

- `POST /api/v1/work-orders`
- `GET /api/v1/work-orders`
- `GET /api/v1/work-orders/{work_order_id}`
- `PATCH /api/v1/work-orders/{work_order_id}/status`
- `POST /api/v1/work-orders/{work_order_id}/evidence`
- `POST /api/v1/work-orders/{work_order_id}/verification`

### GreenPulse

- `GET /api/v1/localities`
- `POST /api/v1/greenpulse/assessments`
- `GET /api/v1/greenpulse/assessments/{assessment_id}`
- `GET /api/v1/greenpulse/indicators?locality_id=...&period=...`
- `POST /api/v1/greenpulse/scenarios`
- `GET /api/v1/greenpulse/scenarios/{scenario_id}`
- `POST /api/v1/greenpulse/action-plans/{assessment_id}/export`

Use request/response schemas, consistent error codes, pagination metadata, filter validation and audit events. Avoid sending large geometries unless requested. Use GeoJSON for bounded map queries or vector tiles when scale requires them.

## 13. Security, roles and privacy

Roles: `citizen`, `volunteer`, `inspector`, `maintenance_coordinator`, `officer`, `data_steward`, `administrator`.

Enforce server-side authorisation. Public users may see privacy-safe tree information and their own case status. Inspectors see assigned cases. Maintenance teams see assigned work. Officers see permitted geographic/service areas. Administrators manage users and system configuration. Data stewards manage dataset releases/imports. Do not rely on frontend hiding as security.

Citizen information: collect the minimum necessary. Separate personal contact details from public report fields. Never publish personal phone/email, private addresses or unredacted photo metadata. Define purpose, consent/legal basis, retention, deletion, access logging and data breach processes before real public use. Do not collect Aadhaar or unrelated sensitive information.

Uploads: validate file type and size, re-encode images where appropriate, strip unnecessary EXIF GPS from public renditions, malware-scan where available, store private originals securely, provide expiring authorised links and prevent executable content.

Security: HTTPS in deployment, secure password hashing, short-lived access tokens/rotation strategy, secrets manager/environment variables, rate limits, CORS allowlist, CSRF protection where cookie auth is used, input validation, SQL parameterisation, dependency scanning, backups, least privilege and audit trails.

## 14. Accessibility, responsive and performance

Target WCAG 2.1 AA and review GIGW 3.0 before any public-sector deployment. Build semantic landmarks, keyboard operation, visible focus, labelled forms, accessible errors, screen-reader announcements, sufficient contrast, text scaling, language labels, captions and text alternatives for maps/charts.

Respect `prefers-reduced-motion`. Mobile users get a simplified hero scene and a responsive application. Map controls must be touch-friendly. Citizen report forms must work on low-end devices and weak connections. Do not put text over moving video without contrast safeguards. Do not rely only on colour for severity or status.

Performance rules: lazy-load the 3D scene; compress/optimise glTF and textures; use responsive images; defer non-critical scripts; pause off-screen animation; avoid full-census client downloads; use map clustering/vector tiles/server bbox; cache safe read-only queries; compress API payloads; paginate tables; and profile WebGL/scroll performance.

## 15. Testing and acceptance

### Backend tests

- Unit tests for risk calculations using manual-transcribed examples and boundary cases.
- Test missing inputs; do not silently default risk values.
- Test score boundaries and ambiguous score categories.
- Test role permissions and cross-user access.
- Test report submission/status transitions.
- Test work-order transitions and verification permissions.
- Test dataset import idempotency and duplicate handling.
- Test geometry validity, SRID transformation and bbox query.
- Test historical snapshot immutability.
- Test source provenance and hash verification.
- Test GreenPulse formulae with transparent synthetic fixtures, but label test fixtures as synthetic.

### Frontend tests

- Route and navigation tests.
- Form validation and error handling.
- Citizen report happy path.
- Map filter and tree-profile selection.
- Inspector form and role-gated actions.
- Risk explanation view.
- Work-order lifecycle.
- GreenPulse caveat/source display.
- Keyboard and reduced-motion checks.

### End-to-end scenario

Create a test-only dataset and explicitly label it simulated. Run: citizen creates report → officer triages/assigns → inspector records assessment → risk result is produced from required inputs → coordinator creates work order → team records completion evidence → verifier closes case → tree history and dashboard update. Ensure test data cannot leak into real-source views.

### Phase gate

A phase is complete only when: implementation exists, tests pass, source limitations are documented, screenshots or demo steps are recorded, relevant docs are updated, and no core control is inert.

## 16. Required documentation deliverables

Create and maintain:

1. `README.md` — purpose, quick start, environment, commands and architecture overview.
2. `docs/PRODUCT_REQUIREMENTS.md` — problem, users, scope, user journeys, success measures.
3. `docs/INFORMATION_ARCHITECTURE.md` — routes, navigation, roles and page functions.
4. `docs/DESIGN_AND_MOTION_SPEC.md` — brand, typography, components, scroll storyboard, responsive/reduced motion.
5. `docs/DATA_CATALOGUE_AND_PROVENANCE.md` — sources, licenses, field mappings, dates, hashes, transformations and caveats.
6. `docs/SYSTEM_ARCHITECTURE.md` — C4-style context/container diagrams, component boundaries and deployment.
7. `docs/DATABASE_AND_API_CONTRACT.md` — ERD, table semantics, APIs, state machines and error contracts.
8. `docs/PHASED_DELIVERY_AND_ACCEPTANCE.md` — task order and gates.
9. `docs/GOVERNANCE_SECURITY_ACCESSIBILITY.md` — data protection, security, accessibility and legal/institutional assumptions.
10. `docs/OPERATIONS_AND_HANDOVER.md` — backups, restore, monitoring, support, ownership, training and exit/portability.
11. `docs/THREAT_MODEL.md` — assets, trust boundaries, risks and mitigations.
12. `docs/DATA_DICTIONARY.md` — field name, type, unit, definition, source and null semantics.
13. `docs/METHODOLOGY_REGISTER.md` — risk method version, GreenPulse definitions, formulas and assumptions.
14. `docs/TEST_STRATEGY.md` — unit/integration/e2e, test data and release checklist.
15. `docs/DECISION_LOG.md` — architecture decisions and reasons.
16. `docs/DEPLOYMENT_RUNBOOK.md` — development/staging/production configuration and rollout.
17. `docs/INCIDENT_RESPONSE.md` — security/data incidents and escalation.
18. `docs/CONTENT_AND_ASSET_REGISTER.md` — image provenance, font licences, media sources and alt text.
19. `docs/GOVERNMENT_PILOT_PROPOSAL.md` — proposed pilot scope, responsibilities, permissions and evaluation; label as proposal, not approval.
20. `docs/KNOWN_LIMITATIONS.md` — current missing data, model limits, integrations not available and known defects.

## 17. Implementation sequence for the coding agent

Do not attempt to generate the whole product in one pass.

1. Inspect repository and report its current state.
2. Create/verify `DECISION_LOG.md` and folder structure.
3. Run existing tests before modification.
4. Establish database and migration baseline.
5. Add provenance and flexible tree-import profiling.
6. Import only after inspecting the real census archive.
7. Implement tree queries and map API.
8. Implement report/inspection/risk/work-order vertical slice.
9. Add tests and verify end-to-end data persistence.
10. Build GreenPulse data contracts and indicator pipeline.
11. Implement the public landing page and app shell with the design/motion spec.
12. Integrate live APIs; remove all placeholder/demo values from production views.
13. Add responsive, accessibility, security and performance review.
14. Update all documents and produce a handover package.

### Required response at the end of each implementation session

Report:
- Files created/modified.
- Features actually implemented.
- Commands/tests executed and results.
- What has not been tested.
- Data sources used and exact release date.
- Any assumptions or simulated fixtures.
- Known bugs/limitations.
- Next smallest buildable milestone.

**Start now by inspecting the existing repository and the actual tree census archive. Do not start by generating a decorative frontend or inventing a schema.**
