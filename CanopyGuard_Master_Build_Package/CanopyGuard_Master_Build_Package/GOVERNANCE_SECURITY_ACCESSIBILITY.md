# Governance, Security and Accessibility — CanopyGuard

## 1. Governance stance

CanopyGuard is a proposed civic/public-interest platform. It is not an official government application, does not have government endorsement and is not integrated with government systems unless such status is formally confirmed. Any future pilot must have an authorised institutional sponsor, data-sharing permission, defined responsibilities and an approved deployment arrangement.

## 2. Data governance

For each dataset establish:

- publisher and distributor;
- lawful access and reuse basis;
- licence/terms and attribution;
- data steward;
- release date and retrieval date;
- permitted use and redistribution limits;
- spatial/temporal limitations;
- retention and update process;
- correction process and source-of-truth hierarchy.

For citizen-generated content establish:

- purpose of collection;
- required fields only;
- privacy notice and consent where applicable;
- visibility level;
- retention period;
- access rights;
- correction/deletion route;
- moderation process for abuse/false reports.

## 3. Privacy

- Do not collect Aadhaar or unnecessary identity documents.
- Separate reporter contact details from report records shown to officers/public.
- Public report tracking uses opaque, rate-limited references or authenticated access.
- Remove unnecessary EXIF metadata from publicly displayed images.
- Private originals are accessible only to authorised users.
- Do not reveal a reporter's home coordinates/contact details on a public map.
- Define deletion/retention schedule and implement it.
- Do not use citizen photos for model training without an explicit, appropriate legal basis and consent.
- Review applicable DPDP Act/Rules commencement and obligations at deployment time; do not assume all provisions commence on the same date.

## 4. Security controls

- Password hashing using an appropriate modern password hash.
- Secure session/token management.
- MFA for privileged roles where practical/required.
- Role and locality-scope authorisation in backend services.
- Rate limiting and abuse prevention on public reports.
- CORS allowlist; secure headers; HTTPS.
- Input validation and parameterised queries.
- File MIME/size validation and safe image processing.
- Malware scanning where available.
- Object storage private by default; expiring authorised links.
- Secrets manager or protected environment variables.
- Dependency and container scanning.
- Database least privilege and network restriction.
- Audit logs for admin and case workflow operations.
- Tested backups and restoration.
- Incident response and breach escalation process.

## 5. Threat model summary

| Threat | Mitigation |
|---|---|
| Fake/spam reports | Rate limits, moderation, duplicate suggestions, abuse controls |
| Malicious file upload | MIME/size validation, re-encoding, scanning, private storage |
| Personal data exposure | Field-level separation, role checks, public DTO allowlist |
| Officer account compromise | Strong authentication, MFA, session controls, audit |
| Data tampering | Append-only releases, audit events, checksums, backups |
| Incorrect risk input | Inspector validation, method version, reviewer sign-off |
| False planting-site claim | Label as candidate; require ownership and site verification |
| Map data misinterpretation | Source date, resolution and layer legend |
| Dependency compromise | Lockfiles, scanning, update review |
| Loss of service/data | Backups, restore test, runbooks, monitoring |

## 6. Accessibility

Target WCAG 2.1 AA and review GIGW 3.0 before government deployment. Specifically:

- semantic landmarks and heading structure;
- keyboard operation;
- visible focus and no keyboard traps;
- accessible labels/instructions/errors;
- contrast and non-colour status cues;
- scalable text and responsive reflow;
- screen-reader descriptions for charts and map controls;
- table/list alternative to spatial map content;
- captions/transcripts for meaningful motion/video;
- `prefers-reduced-motion` support;
- simple citizen language and bilingual readiness;
- accessible PDF/report export.

## 7. Legal and institutional review

This project documentation is not legal advice or proof of compliance. Before a public/government deployment, obtain review for applicable data-protection law/rules, accessibility, cybersecurity audit requirements, data-sharing permissions, procurement, public-record retention, software licensing and institutional responsibilities.
