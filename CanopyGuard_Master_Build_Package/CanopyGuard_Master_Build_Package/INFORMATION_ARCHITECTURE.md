# Information Architecture — CanopyGuard

## 1. Two distinct experiences

CanopyGuard has a public-facing website and an authenticated operational application. Keep their navigation, user tasks and information density distinct.

## 2. Public website map

```text
/
├── /about
├── /platform
├── /greenpulse
├── /data-and-methodology
├── /impact
├── /participate
├── /report
├── /track/:reference
└── /explore
```

### Public header

- Wordmark.
- Platform.
- GreenPulse.
- Data & Methods.
- Impact.
- About.
- Secondary CTA: Explore map.
- Primary CTA: Report an issue.

### Public homepage sections after the cinematic story

1. Mission and core problem.
2. Three pillars: protect trees, assess localities, verify interventions.
3. Live map preview driven by the backend.
4. GreenPulse explanation and one real locality example only if data is available.
5. How the case lifecycle works.
6. Data and methodology transparency.
7. Community participation.
8. Verified pilot impact (hide section or show a launch note until verified data exists).
9. Footer with contact, privacy, terms, accessibility, data sources and project governance.

## 3. Authenticated application map

```text
/app
├── /overview
├── /map
├── /trees/:treeId
├── /reports
├── /reports/:reportId
├── /inspections
├── /inspections/:inspectionId
├── /risk/:inspectionId
├── /work-orders
├── /work-orders/:workOrderId
├── /greenpulse
├── /greenpulse/:assessmentId
├── /planting-planner
├── /analytics
├── /datasets
└── /admin
    ├── /users
    ├── /roles
    └── /audit
```

## 4. App sidebar groups

- Overview.
- Tree intelligence: Map, Tree registry.
- Case operations: Reports, Triage, Inspections, Risk desk, Work orders.
- GreenPulse: Locality assessment, Environmental layers, Planting scenarios.
- Reports & data: Analytics, Dataset provenance, Exports.
- Administration: Users, Roles, Audit, Settings.

Show only permitted actions for the current role; enforce permissions in the backend as well.

## 5. Page function definitions

### Overview
Operational counts queried from database: trees in selected scope, open reports, pending inspection, open work orders, verified closures, recent activity and data freshness. Every metric links to a filtered list.

### Map
Bounding-box query, marker clustering/vector tiles, layer controls, tree search, locality selection, map legend, source date and data-coverage warning. Tree marker click opens the profile drawer.

### Tree profile
Identity, source snapshot, available attributes, observation timeline, reports, inspections, risk assessments and work orders. Clearly distinguish official source fields from field observations and derived fields.

### Reports
Public submission, duplicate suggestions, case reference, evidence, status timeline, private contact fields and authorised staff notes.

### Triage
Queue, validation, assignment, priority reason, missing information, duplicate candidates, due dates and audit events.

### Inspections
Assigned tasks, mobile checklist, GPS accuracy, date/time, photographs, observations, inspector identity and draft/sync status.

### Risk desk
Versioned methodology, required inputs, calculation trace, category, boundary/ambiguity warning, reviewer sign-off. Never infer professional inputs from satellite data.

### Work orders
Intervention type, approval, assignee, schedule, status, completion evidence, verifier and closure history.

### GreenPulse
Locality boundary, selected period, data source coverage, indicators, map overlays, confidence/limitations and saved assessments.

### Planting planner
Potential site candidates, ownership/permission status, utility/soil/water constraints, selected species, growth assumptions, scenario range, capacity and action-plan export.

### Dataset provenance
Publisher, distributor, release date, retrieval date, licence, file hash, formats, fields, CRS, processing method, import state and limitations.

## 6. User access matrix

| Capability | Citizen | Volunteer | Inspector | Maintenance | Officer | Data steward/admin |
|---|---|---|---|---|---|---|
| View public trees | Yes | Yes | Yes | Yes | Yes | Yes |
| Submit issue | Yes | Yes | Yes | Yes | Yes | Yes |
| View own report details | Yes | Yes | Yes | Yes | Yes | Yes |
| Triage/assign reports | No | No | No | Limited if assigned | Yes | Yes |
| Conduct inspections | No | No | Assigned | No | Authorised | Yes |
| Risk assessment | No | No | Qualified/authorised | No | Authorised reviewer | Yes |
| Manage work orders | No | No | No | Assigned | Yes | Yes |
| Verify work | No | No | Authorised verifier | No self-verification | Yes | Yes |
| Import dataset | No | No | No | No | No unless delegated | Yes |
| Manage roles | No | No | No | No | Limited | Admin |
| View audit log | No | No | Own relevant events | Own relevant events | Scoped | Yes |

## 7. Navigation and content principles

- Use plain language in the citizen interface; use technical fields in the professional inspection view.
- Do not make users understand tree taxonomy to submit a report.
- Every page has one primary task and clear secondary actions.
- Show source/freshness metadata where data is displayed.
- Use status text and icons in addition to colour.
- Use breadcrumbs in the operational portal.
- Keep the selected locality visible in GIS and GreenPulse pages.
