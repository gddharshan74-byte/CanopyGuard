# System Architecture — CanopyGuard

## 1. Architecture decision

Use a **modular monolith** for the hackathon and early pilot. One FastAPI deployment owns domain logic; one PostgreSQL/PostGIS database owns transactional data; object storage owns large evidence files; background workers handle long-running imports and geospatial processing. Separate services can be introduced only when scale/team/operational need justifies them.

## 2. Logical architecture

```mermaid
flowchart TB
  subgraph Users[User experiences]
    PUB[Public website]
    APP[Officer application]
    FIELD[Field PWA]
    OPEN[Open data portal]
  end
  subgraph FE[Frontend]
    WEB[React + TypeScript]
    MAP[Leaflet / MapLibre]
    CHARTS[Accessible charts]
    MOTION[Motion + GSAP landing story]
  end
  subgraph API[Backend]
    FAST[FastAPI API v1]
    AUTH[Auth and RBAC]
    DOMAIN[Domain services]
    GEO[Spatial query service]
    GREEN[GreenPulse calculations]
    ING[Ingestion jobs]
    AUD[Audit and provenance]
  end
  subgraph DATA[Storage]
    PG[(PostgreSQL + PostGIS)]
    OBJ[(Object storage)]
    CACHE[(Optional Redis)]
  end
  subgraph SOURCES[External sources]
    TREE[KSRSAC tree census]
    MAN[BBMP Forest Manual]
    S2[Sentinel-2]
    LS[Landsat]
    AQ[CPCB / KSPCB observations]
    WX[KSNDMC / ERA5-Land]
    POP[WorldPop / GHSL]
    OSM[OpenStreetMap]
  end
  PUB --> WEB
  APP --> WEB
  FIELD --> WEB
  OPEN --> WEB
  WEB --> MAP
  WEB --> CHARTS
  WEB --> MOTION
  WEB --> FAST
  FAST --> AUTH
  FAST --> DOMAIN
  DOMAIN --> GEO
  DOMAIN --> GREEN
  DOMAIN --> ING
  DOMAIN --> AUD
  FAST <--> PG
  FAST <--> OBJ
  FAST <--> CACHE
  TREE --> ING
  S2 --> ING
  LS --> ING
  AQ --> ING
  WX --> ING
  POP --> ING
  OSM --> ING
  MAN --> DOMAIN
```

## 3. Runtime boundaries

### Web application

- Public site, report flow and public explore map.
- Authenticated operations portal.
- Mobile field PWA.
- Uses typed `/api/v1` endpoints.
- Never owns authoritative calculations.

### API application

- Authentication/authorisation.
- Tree registry and version snapshots.
- Reports, inspections, risk assessment and work orders.
- Spatial queries.
- GreenPulse saved assessments and scenarios.
- Exports, audit and provenance.

### Database

PostgreSQL/PostGIS stores vector geometry and transactional data. Create GiST indexes on geometry and B-tree/composite indexes on source IDs, status, timestamps and foreign keys. Use SRID 4326 for interchange; use a verified projected local CRS for metric area/distance calculations.

### Object storage

Store original/private photos and derived/public renditions separately. Store metadata in PostgreSQL: object key, file hash, content type, size, owner, related entity, privacy level, upload date and verification state.

### Background processing

Large ZIP parsing, satellite raster processing, report exports and batch analytics should run outside request/response. Start with a simple job table/worker; add Redis/Celery/RQ only if required. Make jobs idempotent and observable.

## 4. Backend layers

- API/router layer: HTTP, authentication dependency, schema validation.
- Application service layer: use cases and transaction orchestration.
- Domain layer: state machines, risk method, prioritisation rules and GreenPulse formulas.
- Repository layer: database query methods.
- Infrastructure layer: PostGIS, object storage, external data adapters, job execution.

Do not put complex calculation logic inside route functions or React components.

## 5. Frontend feature architecture

```text
apps/web/src/
├── app/                 # router, providers, auth guards
├── layouts/             # public/app/auth layouts
├── components/          # shared design-system components
├── features/
│   ├── landing/
│   ├── overview/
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
│   └── provenance/
├── services/            # API client
├── hooks/               # query hooks
├── types/               # domain DTOs
├── lib/                 # schemas, formats, helpers
└── styles/              # tokens, base styles
```

## 6. Backend feature architecture

```text
apps/api/app/
├── main.py
├── core/                # settings, security, observability
├── db/                  # session, base, migrations
├── models/              # persistence
├── schemas/             # Pydantic DTOs
├── api/v1/              # routes
├── services/            # use cases
├── repositories/        # database access
├── domain/              # rules/state machines/methods
├── ingestion/           # census and spatial sources
├── analytics/           # GreenPulse calculations
├── storage/             # object storage adapter
├── integrations/        # approved external integrations
└── tests/
```

## 7. Scaling strategy

- Spatial bbox and locality queries with PostGIS indexes.
- Server-side pagination.
- Point clustering or vector tiles for city-scale map.
- Caching only safe/read-only queries and clear invalidation.
- Background imports/raster analysis.
- Object storage/CDN for images.
- Materialised views or precomputed locality indicators when needed.
- Monitoring for API latency, DB query duration, map tile response and background-job failure.

## 8. Deployment environments

- Local development: Docker Compose, local PostGIS, local object storage or test adapter.
- Staging: sanitised data, test accounts, security headers and CI deployment.
- Production/pilot: approved host, private networking where required, managed secrets, encrypted storage, backups, retention policy and named operational owner.

Do not put real citizen data into public demo hosting without approval and security review.
