# Operations and Handover — CanopyGuard

## 1. Ownership model

A real deployment must have:

- named institutional product owner;
- named data steward for tree census and environmental releases;
- operational owner for reports/inspection/work-order processes;
- technical maintainer and support escalation;
- approved hosting owner;
- documented budget for hosting, storage, maintenance, security and training.

A student team can build and demonstrate the product, but long-term service requires an institution or organisation to accept operational responsibility.

## 2. Environment separation

- Development: synthetic/test data only unless approved.
- Staging: sanitised/test data, production-like configuration.
- Pilot/production: authorised data and real citizen submissions only after approvals.

Never copy live personal data into developer laptops or public demo environments without an approved process.

## 3. Backup and recovery

Document:

- database backup schedule;
- object-storage backup/versioning;
- encryption and access controls;
- backup retention;
- recovery point objective (RPO);
- recovery time objective (RTO);
- restoration test schedule;
- responsible operator;
- restore procedure and verification.

A backup is not considered reliable until restoration has been tested.

## 4. Monitoring

Monitor:

- API availability and latency;
- error rates;
- database health and query duration;
- disk/object storage capacity;
- background job queue and failures;
- map/API traffic and slow spatial queries;
- authentication failures and suspicious activity;
- backup success;
- data import status;
- certificate/secret expiry where applicable.

## 5. Support and maintenance

Create operational procedures for:

- incident triage;
- user access requests;
- dataset refresh and schema changes;
- correction of incorrect tree matches;
- report moderation;
- inspection methodology version updates;
- security updates;
- dependency updates;
- export requests;
- user training and onboarding.

## 6. Handover package

- source code and Git history;
- software bill of materials/dependency list;
- database schema and migration history;
- API/OpenAPI specification;
- dataset catalogue, raw/processed manifests and source licences;
- environment template (no secrets);
- deployment scripts;
- administrator/inspector manuals;
- data dictionary and methodology register;
- tests and test results;
- threat model and security review;
- accessibility review;
- backup/restore runbook;
- incident-response plan;
- known limitations and backlog;
- licence/IP assignment or agreement;
- training and support plan;
- data export/exit plan.

## 7. Government pilot proposal content

A future proposal should contain:

1. Problem statement and local evidence.
2. Existing systems review and non-duplication statement.
3. Pilot geography and selection rationale.
4. Objectives and measurable KPIs.
5. Roles and responsibilities.
6. Data-sharing permissions and licence.
7. Privacy/security/accessibility approach.
8. Technical architecture and hosting proposal.
9. Training/operations plan.
10. Pilot schedule and evaluation method.
11. Costs and ongoing support model.
12. Exit strategy and data/code handover.

Do not represent a proposal as a government-approved project until approval exists.
