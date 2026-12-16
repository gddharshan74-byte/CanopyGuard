# CanopyGuard — Master Build Package

**Product:** CanopyGuard — Bengaluru Urban Tree Intelligence & Environmental Action Platform  
**Flagship module:** GreenPulse — Locality Ecological Adequacy & Greening Intelligence  
**Purpose:** A hackathon-quality proof of concept designed from day one for responsible pilot use and possible future government adoption.

## Read this package in order

1. `MASTER_BUILD_PROMPT.md` — copy/paste instructions for an AI coding agent or development team.
2. `docs/PRODUCT_REQUIREMENTS.md` — users, problem, scope, user journeys and success measures.
3. `docs/INFORMATION_ARCHITECTURE.md` — public website navigation and application page hierarchy.
4. `docs/DESIGN_AND_MOTION_SPEC.md` — visual system, landing-page story, scroll motion, responsive behaviour and interaction rules.
5. `docs/DATA_CATALOGUE_AND_PROVENANCE.md` — genuine data sources, extraction plan, licensing and limitations.
6. `docs/SYSTEM_ARCHITECTURE.md` — frontend, backend, data pipelines, infrastructure and deployment architecture.
7. `docs/DATABASE_AND_API_CONTRACT.md` — entity model, API routes, validation and workflow state transitions.
8. `docs/PHASED_DELIVERY_AND_ACCEPTANCE.md` — build order, phase gates and testable completion criteria.
9. `docs/GOVERNANCE_SECURITY_ACCESSIBILITY.md` — privacy, security, accessibility and government-readiness checklist.
10. `docs/OPERATIONS_AND_HANDOVER.md` — runbooks, ownership, support, backup, monitoring and handover documents.

## Important project rules

- The hackathon is the first release, not the product's end-state.
- Build backend/data foundations first. The 3D landing experience is a designed frontend milestone after the API/data contracts are stable; design exploration may run in parallel, but must not block the working service.
- Use genuine, attributable data. Never manufacture tree records, citizen complaints, inspection outcomes, air-quality readings, land ownership or environmental benefits.
- Label every record as `official_source`, `derived`, `citizen_submitted`, `field_observed`, or `simulated_demo`.
- Simulated demo records must be isolated from real datasets and unmistakably labelled.
- Do not claim government integration, certification, official endorsement, production deployment or regulatory compliance unless formally obtained and verified.
- Every visible control must work, or be clearly disabled and labelled as planned.
- Keep all calculations reproducible, explainable and accompanied by data date, spatial resolution, methodology and uncertainty.

## Current first action

Obtain the actual Bengaluru Tree Census July 2026 archive from the OpenCity dataset catalogue, preserve the original file, record its SHA-256 hash, inspect its actual contents and licence/metadata, and produce a schema/data-quality report. Do not assume that the public archive contains every field listed in the Bengaluru Urban Forest Manual.

## Suggested repository layout

```text
canopyguard/
├── apps/
│   ├── web/                    # React + TypeScript + Vite public site and application
│   └── api/                    # FastAPI modular monolith
├── packages/
│   ├── ui/                     # Shared design-system components (optional initially)
│   └── contracts/              # Shared OpenAPI-generated TS types or schemas
├── data/
│   ├── raw/                    # immutable source archives; do not commit large licensed data
│   ├── interim/                # extracted/standardised intermediates
│   ├── processed/               # repeatable derived outputs
│   └── manifests/               # dataset metadata, hashes and provenance
├── docs/                       # project, data, API, security and operating documentation
├── infra/                      # Docker, deployment and environment templates
├── scripts/                    # ingestion and validation CLIs
├── tests/                      # cross-application or integration test helpers
├── .github/workflows/          # CI checks
├── .env.example
├── docker-compose.yml
└── README.md
```

The repository may initially use the existing backend folder and later converge on this monorepo structure. Do not destroy or overwrite existing work during migration; inspect it and preserve its functionality.
