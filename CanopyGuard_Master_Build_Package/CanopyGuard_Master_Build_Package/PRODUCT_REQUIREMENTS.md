# Product Requirements — CanopyGuard

## 1. Vision

CanopyGuard is a Bengaluru-focused civic technology platform for urban tree protection, locality-level ecological assessment and accountable environmental action. It is designed for a hackathon proof-of-concept and a possible future supervised public pilot.

## 2. Problem statement

Tree inventories, citizen reports, field inspections, environmental layers and maintenance activity may be managed in separate systems or records. The product creates a traceable tree-centred workflow and an evidence-based locality planning workspace.

This is a proposed complement to existing services, not a claim that government tree inventories or grievance channels do not exist.

## 3. Goals

- Make genuine tree-inventory records searchable and spatially accessible.
- Allow citizens to submit privacy-safe, location-linked observations.
- Give authorised staff a structured report triage process.
- Support field inspections and a documented professional risk-assessment method.
- Track maintenance actions through evidence-based verification.
- Assess locality green infrastructure and environmental context using traceable sources.
- Estimate planting scenarios only when canopy targets, growth assumptions and feasible sites are available.
- Make data provenance, uncertainty and limitations visible.

## 4. Non-goals

- Replace municipal authority or emergency services.
- Certify structural tree safety automatically.
- Decide tree removal or pruning autonomously.
- Claim to measure street-level AQI from sparse stations.
- Claim NDVI is tree health.
- Infer land ownership or planting permissions from satellite imagery/OSM.
- Claim real-time government integration without authorisation.
- Calculate carbon/pollution benefits without a validated method and inputs.

## 5. User personas

### Citizen
Needs an easy way to report visible tree issues, attach a photo, provide location and track a reference.

### Field inspector / arborist
Needs assigned records, a mobile checklist, location/evidence capture, inspection history and offline draft capability.

### Case coordinator
Needs to validate reports, merge duplicates after review, assign work and monitor overdue cases.

### Maintenance supervisor
Needs an authorised work order, task status, evidence upload and verification process.

### Environmental planner/researcher
Needs locality indicators, source metadata, spatial comparisons, methodology and exports.

### Data steward/administrator
Needs dataset import, field mapping, release history, user roles, audit records and system health.

## 6. Functional requirements

- FR-01: Ingest a dated tree census snapshot without altering the original archive.
- FR-02: Store source release, retrieval date, file hash, publisher, licence and processing manifest.
- FR-03: Search/filter trees and retrieve tree profiles.
- FR-04: Return map trees by bounding box and filters without loading the whole census client-side.
- FR-05: Store citizen reports and attachments with privacy separation.
- FR-06: Allow authorised triage and assignment.
- FR-07: Store field inspections and structured findings.
- FR-08: Calculate risk only from required, verified inspector inputs and a versioned manual method.
- FR-09: Create and manage work orders with auditable state transitions.
- FR-10: Require evidence and authorised verification before verified closure.
- FR-11: Calculate locality indicators from dated/source-labelled datasets.
- FR-12: Build planting scenarios with explicit parameters and feasibility cap.
- FR-13: Export data and locality action plans with source/method metadata.
- FR-14: Support role-based access, audit events and data retention policies.

## 7. Non-functional requirements

- Maintainable modular monolith.
- Mobile responsive and usable on low-bandwidth connections.
- WCAG 2.1 AA-oriented accessibility and GIGW 3.0 review.
- Traceable calculations and data lineage.
- Secure upload handling and least-privilege access.
- API versioning and documented OpenAPI contract.
- Backups, restore procedures and basic monitoring.
- Responsive map queries using PostGIS indexing.
- Reduced-motion alternative for cinematic landing page.

## 8. Success measures

### Hackathon proof-of-concept
- One real dated tree dataset imported and profiled.
- One pilot locality with documented data coverage.
- A map that queries actual imported records.
- One end-to-end report-to-verified-work-order test using clearly labelled pilot/test records.
- Risk calculation verified against the source manual and test cases.
- One GreenPulse locality assessment with evidence, date and limitations.
- Reproducible local setup and clear demo narrative.

### Future pilot outcomes
- Share of pilot records with verified location.
- Report triage time.
- Inspection turnaround time.
- Share of work orders with completion evidence.
- Share of cases independently verified.
- Revisit rate for trees with observations.
- Sapling survival at defined follow-up intervals.
- Locality-level canopy/green-space indicators over comparable dates.

Do not claim ecological improvement from administrative activity alone.
