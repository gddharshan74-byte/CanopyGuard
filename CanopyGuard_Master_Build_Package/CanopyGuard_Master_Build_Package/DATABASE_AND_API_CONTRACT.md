# Database and API Contract — CanopyGuard

## 1. Key modelling principles

- UUID application primary keys; preserve original official IDs separately.
- Source snapshots are append-only and tied to a dataset release.
- Observations are separate from census attributes.
- Citizen reports are separate from official inspection findings.
- Risk assessments store all inputs, method version, computed output and reviewer.
- Work orders and verifications have independent state histories.
- Derived GreenPulse results store source datasets, formulas and parameters.
- Personal data is separated from public tree/report representations.

## 2. Core tables

### `trees`

`id UUID PK`, `canonical_source_id nullable`, `official_tree_id nullable`, `species_id nullable`, `location GEOMETRY(Point,4326)`, `locality_id nullable`, `ownership_class nullable`, `match_confidence nullable`, `created_at`, `updated_at`.

Do not make the official tree ID globally unique until the source schema and release matching are verified.

### `dataset_releases`

`id UUID PK`, `dataset_key`, `publisher`, `distributor`, `release_label`, `published_at nullable`, `retrieved_at`, `source_url`, `original_filename`, `sha256`, `licence_name`, `licence_url nullable`, `crs`, `record_count`, `schema_json`, `processing_version`, `limitations_json`, `status`.

### `tree_snapshots`

`id UUID PK`, `tree_id FK`, `dataset_release_id FK`, `source_feature_id nullable`, `raw_attributes JSONB`, `parsed_attributes JSONB`, `geometry`, `imported_at`. Unique per reliable tree/release/source identity combination. Preserve raw attributes.

### `species`

`id UUID PK`, `scientific_name`, `common_names JSONB`, `taxonomic_source`, `taxon_id nullable`, `native_status nullable`, `verification_status`.

### `observations`

`id UUID PK`, `tree_id nullable FK`, `submitted_by nullable FK`, `observation_type`, `observed_at`, `location`, `gps_accuracy_m nullable`, `condition_fields JSONB`, `source_class`, `verification_status`, `notes nullable`.

### `citizen_reports`

`id UUID PK`, `reference_code unique`, `tree_id nullable FK`, `reporter_private_id nullable`, `category`, `description`, `location`, `status`, `priority_reason nullable`, `created_at`, `updated_at`, `assigned_to nullable`, `visibility`.

### `reporter_private_details`

`id UUID PK`, `report_id FK`, `name nullable`, `contact nullable`, `consent_record_id nullable`, `retention_until nullable`. Restrict access; never expose in public serializers.

### `inspections`

`id UUID PK`, `tree_id FK`, `report_id nullable FK`, `inspector_id FK`, `inspection_type`, `scheduled_at nullable`, `inspected_at nullable`, `location`, `gps_accuracy_m nullable`, `findings JSONB`, `status`, `method_version`.

### `risk_assessments`

`id UUID PK`, `inspection_id FK`, `method_version`, `input_values JSONB`, `risk_score nullable`, `target_score nullable`, `hazard_score nullable`, `classification nullable`, `boundary_review_required`, `calculation_trace JSONB`, `assessed_by`, `reviewed_by nullable`, `created_at`.

The exact calculation formula and input values must come from the verified Forest Manual form. Do not implement from a secondary summary.

### `work_orders`

`id UUID PK`, `tree_id FK`, `inspection_id nullable FK`, `report_id nullable FK`, `intervention_type`, `description`, `priority`, `status`, `assigned_team nullable`, `assigned_to nullable`, `scheduled_start nullable`, `due_at nullable`, `created_by`, `approved_by nullable`, `created_at`, `updated_at`.

### `work_order_evidence`

`id UUID PK`, `work_order_id FK`, `object_key`, `evidence_type`, `uploaded_by`, `uploaded_at`, `checksum`, `verification_status`.

### `verifications`

`id UUID PK`, `work_order_id FK`, `verifier_id FK`, `verified_at`, `result`, `comments`, `evidence_ids JSONB`.

### `locality_assessments`

`id UUID PK`, `locality_id`, `boundary_version`, `geometry`, `period_start`, `period_end`, `status`, `created_by`, `created_at`, `method_version`, `summary_json`.

### `environmental_indicators`

`id UUID PK`, `assessment_id FK`, `indicator_key`, `value_numeric nullable`, `value_text nullable`, `unit`, `source_release_id FK nullable`, `method`, `resolution_m nullable`, `observed_at nullable`, `confidence_label`, `coverage_json`, `limitations_json`, `parameters_json`.

### `planting_scenarios`

`id UUID PK`, `assessment_id FK`, `target_definition`, `planning_horizon_year`, `species_mix_json`, `growth_assumptions_json`, `survival_range_json`, `overlap_assumption`, `candidate_site_ids JSONB`, `capacity_count nullable`, `estimated_count_low nullable`, `estimated_count_base nullable`, `estimated_count_high nullable`, `limitations_json`, `created_by`, `created_at`.

### Audit

`audit_events`: actor, role, action, entity type/id, timestamp, request ID, before/after field summary, source IP where lawful/necessary. Do not log passwords, tokens or private image contents.

## 3. State machines

### Report

`submitted → received → under_review → assigned → inspection_pending → inspected → action_required / no_action_required → resolved_pending_verification → closed`

Additional states: `needs_information`, `duplicate_candidate`, `rejected_with_reason`, `reopened`. A report should not be permanently deleted merely because it resembles a duplicate; human review is required.

### Inspection

`draft → submitted → reviewed → accepted / needs_reinspection`.

### Work order

`draft → awaiting_approval → approved → assigned → scheduled → in_progress → completed_pending_verification → verified_closed`.

Possible alternate states: `rejected`, `cancelled_with_reason`, `reopened`. Enforce state transitions in backend domain services.

## 4. API conventions

Base path `/api/v1`. JSON responses use ISO-8601 UTC timestamps. Include `request_id` in error responses. Use cursor or page pagination for lists. Map endpoint uses bounded bbox and filters; validate bbox ordering and maximum area/record limit.

### Trees

- `GET /trees` filters: `q`, `species`, `condition`, `locality_id`, `source_release_id`, `page`, `page_size`.
- `GET /trees/{tree_id}`.
- `GET /trees/{tree_id}/history`.
- `GET /trees/{tree_id}/observations`.
- `GET /map/trees?bbox=west,south,east,north&...`.

### Reports

- `POST /reports` create public report.
- `GET /reports/{reference}` privacy-safe public tracking.
- `GET /officer/reports` role restricted list.
- `PATCH /officer/reports/{id}` triage/status update.
- `POST /officer/reports/{id}/assign` assign inspector.
- `POST /reports/{id}/evidence` upload evidence through authorised storage flow.

### Inspection / risk

- `POST /inspections` create draft or scheduled inspection.
- `PATCH /inspections/{id}` update observations.
- `POST /inspections/{id}/submit` submit inspection.
- `POST /inspections/{id}/risk-assessments` calculate/store using a specific method version.
- `GET /risk-methods/{version}` return method definition and source.

### Work orders

- `POST /work-orders`.
- `GET /work-orders`.
- `GET /work-orders/{id}`.
- `PATCH /work-orders/{id}/status`.
- `POST /work-orders/{id}/evidence`.
- `POST /work-orders/{id}/verification`.

### GreenPulse

- `GET /localities`.
- `POST /greenpulse/assessments`.
- `GET /greenpulse/assessments/{id}`.
- `GET /greenpulse/assessments/{id}/indicators`.
- `POST /greenpulse/scenarios`.
- `GET /greenpulse/scenarios/{id}`.
- `POST /greenpulse/action-plans/{assessment_id}/export`.

### Dataset administration

- `GET /datasets`.
- `GET /datasets/{release_id}`.
- `POST /admin/datasets/import`.
- `GET /admin/import-jobs/{job_id}`.

## 5. Standard error shape

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A required field is missing.",
    "details": [],
    "request_id": "<request-id>"
  }
}
```

Do not include stack traces or secret values in client errors.

## 6. Required integration tests

- Tree import → profile query → map bbox query.
- Citizen report → officer triage → inspector assignment.
- Inspection submission → risk calculation with known fixtures.
- Work order creation → completion evidence → verification.
- Role denial for unauthorised actions.
- Public report endpoint never returns private contact fields.
- Dataset snapshot remains immutable.
- GreenPulse assessment links each indicator to its source release and method.
