# Phased Delivery and Acceptance — CanopyGuard

## Delivery principle

Complete each phase vertically: database → backend → frontend → integration → testing → documentation. The next phase starts only after the current gate is demonstrated. The hackathon is time-boxed, so reduce scope instead of fabricating functionality.

## Phase 0 — Foundation and data validation

### Tasks

- Inspect and preserve existing repository.
- Set up Docker Compose and PostGIS.
- Configure settings, secrets, logs and health checks.
- Create migrations and initial models.
- Download and profile the real tree census archive.
- Add dataset manifest and file hash.
- Import a controlled pilot subset after validation.
- Implement tree and map read APIs.

### Acceptance

- API starts locally using documented instructions.
- Database migrates from an empty volume.
- Dataset importer is repeatable/idempotent.
- Schema/data-quality report is generated.
- Map query returns real records in valid geographic bounds.
- No unverified field assumptions.

## Phase 1 — Operational core

### Page order

1. Command Centre (after metrics exist).
2. GIS Map and Tree Explorer.
3. Citizen Report.
4. Officer Case Management/Triage.
5. Field Inspection.
6. Risk Assessment.
7. Maintenance and Verification.

### Acceptance

- A user can find a source tree by ID and map location.
- A citizen can submit a report and receive a secure reference.
- Public tracking does not reveal private data.
- Officer can triage and assign.
- Inspector can submit a field inspection with evidence.
- Risk calculator has a versioned method and boundary tests.
- Work order can be created and assigned.
- Completion evidence can be uploaded.
- An authorised verifier can close or reopen.
- All important transitions have audit events.
- Dashboard values match database queries.

## Phase 2 — GreenPulse

### Page order

1. Locality selection and data coverage.
2. Green cover and population context.
3. Air-quality and climate context.
4. Green-space accessibility.
5. Biodiversity indicators.
6. Planting feasibility and scenario engine.
7. Action-plan export.

### Acceptance

- Boundary and source dates are displayed.
- Each indicator has value/unit/method/source/date/resolution.
- Missing data is shown as missing, not imputed silently.
- Heat is labelled land-surface temperature where sourced from Landsat.
- Air quality is station-specific unless a validated model exists.
- Vegetation index is not labelled individual-tree health.
- Green-space access uses validated parks and appropriate network method or is labelled approximate.
- Tree count scenario uses canopy gap, crown growth, survival, overlap and verified candidate capacity.
- Planting recommendations identify ownership/utility/site approval as required checks.
- Action plan explains trade-offs and alternatives.

## Phase 3 — Advanced ecology/community

- Biodiversity and tree equity.
- Community participation and adoption.
- Sapling follow-up and survival.
- Satellite change detection.
- Locality/ward comparison.

Acceptance: all indicators use comparable periods, verified source metadata and repeatable calculations.

## Phase 4 — Government readiness

- Security review and threat model.
- Accessibility and GIGW 3.0 conformity review.
- Kannada localisation.
- Offline inspection PWA and sync conflict handling.
- Integration adapters after approvals.
- Backup/restore test.
- Monitoring and incident process.
- Handover and support model.

Acceptance: named owner, approved environment, tested migration/backup/restore, documented operations and formal institutional permissions.

## Hackathon minimum showcase

If time is short, prioritise the following real vertical slice:

1. Real tree census import and map.
2. Tree profile.
3. Citizen report.
4. Officer triage.
5. Inspection form.
6. Versioned risk calculation.
7. Work order + evidence + verification.
8. GreenPulse single-locality assessment using at least 2–3 real, complementary datasets, with limitations shown.

A beautiful 3D landing page is an amplifier, not a substitute for this working core.

## Release checklist

- [ ] Data sources/licences documented.
- [ ] No simulated records in real views.
- [ ] Tests pass.
- [ ] API docs updated.
- [ ] Accessibility smoke test.
- [ ] Mobile/responsive smoke test.
- [ ] Reduced-motion tested.
- [ ] Secrets not committed.
- [ ] Backup/restore instructions present.
- [ ] README setup instructions tested on a clean environment.
- [ ] Known limitations documented.
- [ ] Demo data visibly labelled.
