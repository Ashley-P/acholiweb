# Reference departures and prototype limits

## Public visitor demonstration

The public journey starts as Henry Otim and uses private disposable registries and a fixed illustrative count of 12,864 views. Visitors can create invented demo accounts in their own datasets. Henry’s incoming/outgoing request examples and the extended-family bridge exist in the public seed. The original internal fixtures remain available for operator review. Real registration, verified ownership and persistent shared records belong to the hosted service. Replace the dummy count with hosting analytics when that work is approved. Configure the owner’s feedback inbox with `DEMO_FEEDBACK_ADDRESS` when supplied.

The [accepted prototype handoff](<design/Design Handoff - AcholiWeb Local Prototype.md>) overrides the supplied HTML v0.8 and Word SRS v0.3. The SRS was read through its OOXML paragraphs/tables with the documents skill; no layout assessment or document edit was needed. Relevant sections were population/family fields (4.1), skills/business discovery (4.2), input validation (7) and requester-specific disclosure (9).

| Reference | Prototype decision and reason |
| --- | --- |
| Browser-local state and simulated form submission in HTML | Fastify and file-backed SQLite own shared records, searches, permissions and visualisations, so interactions affect the same persisted data. |
| Independently deployable services, cloud storage and deployment | One local backend and SQLite, as accepted for a bounded experiment. No hosted service or remote runtime resource. |
| First/surname and optional second/third names, repeated relative sub-records | Flexible display names and explicit links to shared people. Avoid universal inherited-surname assumptions and duplicated parents. |
| Full census and detailed professional fields | Minimal name, birth year/uncertain-child status, residence, home area, birthplace and restricted email/phone; multiple free-text skills and yes/no availability. No invented clans, sensitive demographic fields, qualifications credential workflow or detailed CV. This makes the selected journeys and views practical without implying census completeness. |
| Nested spouse/children records and manually entered grandparents | Explicit parent-child and current/past spouse links; optional dates; derive grandparents. Children need no marriage. Unknown relatives remain missing links or incomplete records. |
| Children's names restricted at every generation | Restrict minor identities and uncertain-age child records; adult descendant names stay discoverable. Backend projections and searches apply the same rule. |
| Consent notifications, automatic decisions and audit-service infrastructure | In-app request inbox, named field requests, approval/denial/revocation stored locally. No mail/SMS, grant expiry or tamper-evident audit history. Requests are mutable demo state, not a formal consent ledger. |
| Real authentication and payments | Password-free demo actor switching and subscriber flag. Account linking transfers record control without verification. No claim that these authenticate a human or collect payment. |
| Skills form with one combined save across qualifications/work/business panels | Separate focused saves for a person's professional profile and each managed business. The reduced model has several businesses and no qualification/CV panels. |
| Public profession/business browsing and calendar availability | All member accounts can browse; creation/editing needs subscriber entitlement. Availability is yes/no. Contact information remains on controlled person records rather than an extra public business-contact field. |
| Business description optional plain text, up to 10000 characters | Preserve this useful reference detail, with validation and text rendering. Other business fields are name, category, location and availability; detailed staffing/project counts are excluded from the minimal model. |
| BOQ/project files, AI/voice support and internal staff HR | Excluded by the accepted handoff; not promised future delivery. Demo administration is limited to corrections, stewardship and reset. |
| Large registration wizard, support bubble and broader module navigation | Task-based navigation for overview, people/families, skills/businesses, access requests and administrator tools. Keeps the approved connected workflows reachable. |

## Restoration work before broader use

All fixtures are invented. The bounded name pool, fictional distributions and chart counts cannot establish cultural or demographic representativeness. Local Acholi review is required before presenting them as such.

This version uses an experimental synchronous SQLite driver. Work runs on the backend event loop; concurrent hosted traffic, unbounded dataset growth and long-running queries would require measurement and a revised driver/concurrency strategy. The driver is contained behind the registry/database modules; this does not establish that replacement is cost-free.

File-backed databases use WAL with full synchronization and exclusive access. An isolated test on this computer found slow default rollback-journal writes on E:; WAL improved those measured writes without selecting reduced power-loss durability. Exclusive access enforces one backend per database and prevents concurrent connections on the installed SQLite version. Stop the app before opening the database in a tool or copying it. See ADR 0004 and `docs/verification/sqlite-write-latency.md`; these timings are observations, not hardware-independent guarantees.

Before any real participant or hosted operation, separately establish authentication/identity verification, account claims, consent/retention/deletion procedures, deployment and backups, exposure controls, security review and data-protection responsibilities. This prototype does not claim the SRS's ASVS or WCAG certification, encryption-at-rest, real notification delivery or production operation. Full-day birth dates are absent; conservative year-only age handling can keep an already18-year-old restricted until adulthood is unambiguous from the year.
