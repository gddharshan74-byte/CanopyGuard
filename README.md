# CanopyGuard

**Bengaluru Urban Tree Intelligence & Environmental Action Platform**  
*A CODE4CLIMATE 24-hour proof of concept*

CanopyGuard is an urban-forestry intelligence and civic-action platform designed to help communities and city teams understand tree-related concerns, coordinate field response, and track environmental action. It brings tree information, citizen reports, inspections, operational prioritisation, maintenance workflows, and impact information into one connected experience.

> **Prototype and data note:** CanopyGuard is a hackathon proof of concept, not an official Bengaluru tree census or a replacement for BBMP or other government systems. The repository includes demonstration data and some illustrative/modelled environmental indicators. Do not interpret demonstration values as verified citywide measurements. Confirm data provenance and coverage before using any output for operational or policy decisions.

## Team

Fill in the confirmed team details before final hackathon submission:

- **Team number:** 34
- **Team name:** THE FLASH
- **Team members:** Dharshan G, Pavin K Pradeep , ShreeRam Prakasan

## The problem

Urban trees provide shade, help moderate local temperatures, support biodiversity, and contribute to healthier neighbourhoods. Yet information about tree condition, public reports, inspections, maintenance needs, and completed interventions can be fragmented across people and processes. This makes it harder to identify urgent cases, coordinate field work, and demonstrate what action was taken.

CanopyGuard prototypes a connected workflow that turns a public observation into a trackable case and, where appropriate, a verified maintenance action.

## Key capabilities

- **Urban tree explorer and GIS:** Explore mapped tree records and available green-space/context layers.
- **Citizen reporting and tracking:** Submit a tree-related concern with location and supporting details, then follow its reference/status.
- **Officer case management:** Review incoming reports, triage cases, assign field follow-up, and track case progress.
- **Operational Priority Engine:** Rank operational cases using an explainable, rule-based score and reasons, helping teams decide what to review first.
- **Field inspections and risk assessment:** Capture inspection information and keep operational urgency distinct from a tree's structural-risk assessment.
- **Work orders and maintenance tracking:** Connect approved interventions to execution and completion evidence.
- **GreenPulse:** Explore locality-level ecological adequacy and greening information.
- **Environmental and biodiversity analytics:** View environmental-stress, biodiversity/equity, planting, and impact-oriented views where data is available.
- **Data provenance and methodology:** Provide a place to document sources, methods, limitations, and the status of information.
- **Community participation:** Support community-facing engagement and stewardship workflows.

Feature availability and displayed records depend on the configured environment and data loaded into it.

## How the workflow works

1. **Report:** A resident submits a tree-related observation, such as a fallen tree, obstruction, leaning tree, or damaged branch, with the available location/details and evidence.
2. **Triage:** An authorised coordinator reviews the incoming report and determines the appropriate follow-up.
3. **Prioritise:** The Operational Priority Engine calculates a transparent operational-priority score and lists the reasons contributing to it. This is a case-management aid, not an automated structural-safety verdict.
4. **Inspect:** An assigned field inspector records observations and any required assessment.
5. **Plan action:** The responsible team can create or update a maintenance/work order based on the review and inspection.
6. **Complete and verify:** The intervention is recorded with completion information/evidence and the case can be reviewed for closure.
7. **Review impact:** Aggregated operational, environmental, and community views help users understand activity and identify gaps.

## Operational Priority Engine

The Priority Engine is **rule-based and explainable; it is not a machine-learning model**. It uses operational signals from the report and case context to calculate a priority level and show reasons. Signals in the implemented scoring logic include report category, urgency-related language, repeated/matching reports, photographic evidence, overdue status, and prior high-risk assessment context.

Operational priority answers **“what should the team review first?”** It is not the same as a professional assessment of tree structural risk, and it should not be used as a substitute for an on-site inspection or qualified judgement.

## Technology stack

### Frontend

- Next.js 16 and React 19
- TypeScript and Tailwind CSS
- TanStack Query for server-state/data fetching
- MapLibre GL for interactive mapping
- Recharts for data visualisation
- Three.js / React Three Fiber and Drei for 3D experiences
- GSAP and Motion for interface and scroll animation
- Lucide icons

### Backend and data

- Python and FastAPI
- SQLAlchemy and Pydantic
- PostgreSQL with PostGIS spatial capabilities
- Docker Compose for the local PostGIS database service

The exact package versions are maintained in `frontend/package.json` and `backend/requirements.txt`.

## Repository structure

```text
CanopyGuard/
├── backend/                         # FastAPI API, models, schemas, services and tests
├── frontend/                        # Next.js application
├── CanopyGuard_Master_Build_Package/ # Product, design, architecture and delivery documentation
├── CanopyGuard_Master_Build_Package.zip
├── CanopyGuard_Master_Build_Prompt.md
├── docker-compose.yml               # Local PostGIS database service
├── UI_UX_POLISH_PHASE3.md            # UI/UX polish change notes
└── README.md                         # Project overview and setup guide
```

## Requirements

Install the following before starting local development:

- Git
- Python 3.12 (recommended for the current backend environment)
- Node.js 20.9 or later and npm
- Docker Desktop with Docker Compose, or a compatible PostgreSQL/PostGIS 16 database

## Local setup

The following steps describe a local development setup. Do not use the example development database credentials or development configuration for a public/production deployment.

### 1. Clone the repository

```bash
git clone https://github.com/gddharshan74-byte/CanopyGuard.git
cd CanopyGuard
```

The hackathon implementation is currently published on the `feature/canopyguard-ui-priority` branch. To check out that version:

```bash
git switch feature/canopyguard-ui-priority
```

### 2. Start PostgreSQL with PostGIS

From the repository root:

```bash
docker compose up -d db
```

The Compose service exposes PostgreSQL on port `5432` and creates a persistent Docker volume. Its local development defaults are defined in `docker-compose.yml`. Change credentials before using the service beyond local development.

### 3. Configure the backend

Create a local `backend/.env` file. **Do not commit this file.** Configure the values required by `backend/app/core/config.py` for your environment. The current configuration includes the following settings:

```dotenv
APP_NAME=CanopyGuard
APP_ENV=development
DEBUG=true
API_V1_PREFIX=/api/v1
DATABASE_URL=postgresql://canopyguard:canopyguard_dev@localhost:5432/canopyguard
SECRET_KEY=replace-with-a-long-random-local-development-secret
ACCESS_TOKEN_EXPIRE_MINUTES=60
ALGORITHM=HS256
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Use a unique secret and the correct database URL for your own setup. Never reuse credentials from a shared demo environment. For a hosted database, use the connection string and TLS requirements supplied by that database provider.

### 4. Install and start the backend

In a terminal:

```bash
cd backend
python -m venv .venv
```

Activate the environment:

**Windows PowerShell**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**

```bash
source .venv/bin/activate
```

Install dependencies and start the API:

```bash
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Before using the application with a new database, initialise its schema using the database migration/bootstrap procedure documented for the selected backend build. Do not execute preview SQL files against a production database without reviewing them and confirming the intended migration order.

### 5. Configure and start the frontend

Open a second terminal:

```bash
cd frontend
npm ci
```

Create `frontend/.env.local` if the frontend API configuration requires it. Set the API base URL to the local backend (`http://127.0.0.1:8000`) using the environment-variable name expected by the frontend API client in this checkout. Keep `.env.local` local; it is ignored by Git.

Start the development server:

```bash
npm run dev
```

On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution policy blocks the npm PowerShell shim.

Open the frontend at:

- <http://localhost:3000>

### 6. Verify the backend

When the backend is running, these endpoints are available in the current application configuration:

- Health: <http://127.0.0.1:8000/health>
- Readiness: <http://127.0.0.1:8000/ready>
- Interactive API documentation: <http://127.0.0.1:8000/api/v1/docs>
- OpenAPI schema: <http://127.0.0.1:8000/api/v1/openapi.json>

A healthy readiness response depends on a reachable and correctly initialised database.

## Using the application

1. Open the frontend and sign in with an account provisioned for your local/demo environment.
2. Explore the public tree and map views.
3. Use the reporting flow to create a tree-related report with the available details and evidence.
4. Sign in with an authorised coordinator/inspector account to review the case queue and its priority reasons.
5. Open a case to review its details, coordinate inspection, and track the relevant workflow steps.
6. Explore GreenPulse, environmental, biodiversity/equity, planting, community, provenance, and impact views as available in the configured dataset.

Access to officer and administrative workflows is role-controlled. Demo credentials, where supplied separately for an event demonstration, should be used only in the designated demo environment and must not be treated as production credentials.

## Testing and quality checks

Backend tests are located under `backend/tests`. From the backend directory, with the virtual environment activated, run:

```bash
python -m pytest
```

Frontend lint and production build checks can be run from the frontend directory:

```bash
npm run lint
npm run build
```

On Windows PowerShell, use `npm.cmd run lint` and `npm.cmd run build` if required by the local execution policy.

## Data sources, attribution and limitations

- Review the project's **Data and Methodology** and **Data Provenance** sections/pages for the source, method, coverage, date, and limitations of individual datasets.
- Attribute external datasets, map tiles/basemaps, APIs, imagery, and third-party assets according to their provider terms and licences. Do not assume that every displayed dataset is unrestricted or suitable for redistribution.
- Demonstration records and illustrative/modelled environmental indicators must be labelled as such. They are not verified measurements of all Bengaluru trees or neighbourhoods.
- Operational priority is a transparent workflow aid, not an AI/ML prediction and not a substitute for professional inspection.
- CanopyGuard is a prototype intended to demonstrate a possible complementary workflow. It does not claim official government integration, endorsement, or replacement of existing civic systems.

## Security notes

- Never commit `.env`, `.env.local`, database credentials, signing keys, API tokens, uploaded private evidence, or production data.
- Use strong unique secrets and restrict CORS origins in deployed environments.
- Do not expose development accounts or demo credentials in a public deployment.
- If a secret has ever been committed, rotate it at the issuing service. Deleting the file in a later commit does not remove it from Git history.

## Hackathon demonstration

- **Project:** CanopyGuard — Bengaluru Urban Tree Intelligence & Environmental Action Platform
- **Event:** CODE4CLIMATE — 24-hour build
- **Demo branch:** `feature/canopyguard-ui-priority`
- **Repository:** <https://github.com/gddharshan74-byte/CanopyGuard>

For evaluation, use a configured demonstration environment with judge-accessible accounts and a working database. A local development URL is not publicly accessible to judges; provide a deployed URL or a recorded walkthrough separately when available.

## Acknowledgements

CanopyGuard is built with the open-source libraries and infrastructure listed in `frontend/package.json`, `backend/requirements.txt`, and `docker-compose.yml`. Dataset-specific providers, map/basemap providers, API providers, and licences should be credited in the project's data catalogue/provenance documentation and in the interface wherever their terms require attribution.

---

*Built as a climate-tech prototype to make urban tree observations more actionable, field work more traceable, and environmental information easier to explore.*
