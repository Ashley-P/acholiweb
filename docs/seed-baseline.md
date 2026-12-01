# Named registry baselines

## Private visitor starting data in 0.12.0

Private datasets use the deterministic internal seed plus a transactional visitor overlay. Their baseline versions are Scenario 1.1.0, Population 1.2.0 and Extended family 1.1.0. Henry Otim (p001, a-review) is a subscriber and business manager. The overlay gives him separate incoming and outgoing requests. In Extended family it records Roger Owor (p563) as parent of Ruth Ageno (p013), Henry’s parent, linking him to the existing large family without changing its generations. All people, businesses, requests and links here are synthetic. Reset rebuilds this same visitor seed inside the active private database.

## Original internal review baselines

Operator mode uses Scenario baseline 1.0.0 and Population baseline 1.1.0 under
`data/registries/`, or `REGISTRY_DATA_DIR`. Scenario has20people/5accounts/10businesses;
Population has5,000people/1,001accounts/1,009businesses. Both include the20core
people, original field requests and curated family/business consent states.
Additional population families do not flood the core request queues. See
`docs/scenario-guide.md` and its shared in-app source for coverage.

Registry identity is stored in `meta.registry_profile`. Opening an explicitly
named profile refuses a legacy or mismatched file before journal/schema changes.
Reset reads the stored profile and recreates its complete baseline; another
registry and the separate selection.json are untouched. Selection survives
server restart, initially Scenario; Population is created on first selection.
The old single-registry file remains intact, unused and unlisted.

Population 1.1.0 replaces the 245-name repeating pool with 5,000 distinct seeded
full names. It combines more ordinary given names with the same bounded Acholi
name components, reserving the core names. This is seed variety, not a uniqueness
constraint on people; deliberate duplicate-name workflows remain supported.
Of the 4,980 generated background records, 3,984 reside overseas, across 59 cities
in 42 countries covering Africa, Europe, Asia, North/South America and Oceania.
The other 996 reside in Uganda. Home areas/birthplaces remain mostly Uganda-based;
residence is independent of name, kinship and nationality. Distribution is fictional.
All 20 core records, IDs, accounts, relationships and consent examples are unchanged.

Existing files keep their saved records and actual baseline metadata on reopen.
Only a fresh Population file or administrator-confirmed Population reset adopts
1.1.0. Discovery advertises the available reset baseline; bootstrap reports the
actual persisted version, which can remain 1.0.0 until reset. Scenario/legacy
baselines remain 1.0.0; no automatic reseeding or schema migration is involved.

## Legacy baseline reference

The following describes the old 500-person seed retained for isolated legacy
single-file fixtures. It is not a third production registry or the current
Scenario/Population count. Original user data is not imported into the new files.

The deterministic baseline contains 500 invented people, 101 member accounts,
68 invented businesses and three access requests. It combines 20 explicit review
fixtures with 48 ten-person family groups. Every person has a stable `pNNN`
identifier; accounts and relationships reference these shared records.

## Review fixtures

| Account | Person | Purpose |
| --- | --- | --- |
| a-review | p001 Henry Otim | Subscriber; two current spouses, one past spouse, adult child, parents and derived grandparents. |
| a-steward | p002 Grace Atim | Subscriber; stewards p005 (minor), p006 (uncertain-age child), p007 (adult parent) and incomplete relatives. |
| a-admin | p003 Alex Okello | Subscriber administrator; corrections, stewardship reassignment and complete reset. |
| a-basic | p004 Ruth Akello | Non-subscriber with saved skills and two businesses to exercise retained read access. |
| a-requester | p008 Esther Lawino | Subscriber; requests information from a different approver, with an international spouse. |

The three initial requests are a pending identity request for p005 by a-requester,
an approved email request for p002 by a-requester, and a denied phone request for
p007 by a-basic. The account holder or record steward can exercise their later
decision transitions. Reset restores all three to their original states.

## Variation and limits

Each generated family includes several generations, siblings, spouses, a child
and an unlinked person. Some children have only one recorded parent; some parents
have no marriage link. Dates are optional and most seeded links have no dates.
Some birth years and locations are unknown. All seeded account holders are adults.
The seed's age fixture reference is 2026; the application assesses ages at runtime.
Known parent/child birth years differ by at least 18 years in this baseline, a
fixture-generation choice rather than a rule imposed on real families. Every
dated spouse relationship begins after both people are 18 by the recorded years.

Names use the bounded components from [Acholi context research](<research/Research - Acholi Context for Synthetic Data.md>) and
ordinary given names, with a small selection of independently composed international
names. Repeated display names are deliberate. Names never generate kinship,
nationality, ethnicity, gender, religion or inferred personal histories. The seed
does not invent clans or claim culturally representative naming or distributions.

Place labels identify district/city/municipality and country, including the eight
Acholi district anchors, Gulu City, Kitgum Municipality, Kampala and UK residences.
No coordinates or individual positions are invented. Residence, home area and
birthplace vary independently. Skill and business categories serve the accepted
discovery and visualisation tasks; their frequencies are fictional.

Emails use reserved `.test` names. Phone values use `DEMO-NNNN` strings instead of
reachable telephone numbers. All businesses explicitly carry `Demo` names.
Some contacts, professions and location fields are empty to exercise incomplete
profiles. Minor/uncertain-age identity disclosure remains a backend responsibility.

## Persistence and versioning

SQL migration `001-initial.sql` establishes schema version 1; migration
`002-consent-workflows.sql` advances it to schema 2, preserving existing records
and approved access while adding consent workflows. SQLite's `user_version`
records the applied version. A database newer than the supported schema is rejected. Normal
startup seeds only an empty migrated file without baseline metadata; the presence
of a baseline marker preserves edits even if the data differs from the original.
Files containing records but no marker are rejected instead of overwritten.

The reset operation deletes and recreates every mutable demo table inside one
transaction, preserving state if any step fails. It restores baseline metadata,
people, accounts, stewardship, family links, professions, businesses and requests.
File-backed connections use WAL journaling with FULL synchronization and acquire
EXCLUSIVE access before the first database read. Only one backend or external
SQLite connection may access a file at a time; stop the backend before inspecting
or copying its database. WAL support on a local filesystem is required. The
installed SQLite 3.51.2 has a documented multi-connection WAL-reset race, so this
single-connection policy is enforced rather than assuming that runtime is patched.
See [the measured write-latency investigation](verification/sqlite-write-latency.md)
for the observed E: write delays, selected correction, lifecycle regression and
runtime constraints. In-memory fixtures remain private and do not use file WAL.
Baseline version is independent of application semantic version. Dates are fixed
to keep reset deterministic: as calendar time passes, known-year minors will
eventually become adults under the runtime visibility rule. The unknown-age child
fixture stays restricted until its record is explicitly established as adult.
Future review sessions needing the same age cohorts must deliberately revise the
seed and baseline version; startup never adjusts birthdays or rewrites records.
No automatic reset or demographic claim is implemented. Version 0.3.0 adds
schema 2 and involved-party proposal/update history; this is not general per-action
undo or a complete audit log. The reset baseline remains 1.0.0.

## Reference assessment and focused verification

The supplied SRS v0.3 sections 4.1.1–4.1.6 support the selected contact,
residence, identity, family, birth-year, birthplace and ancestral/home-area inputs;
sections 4.2.1 and 4.2.4 support skills and business records. The accepted handoff
deliberately reduces these to flexible display names and place labels rather
than mandatory surname components, a full country/subdivision catalogue, clan
data, qualifications or residence-history screens. Multiple spouses and explicit
parent links exercise the selected lineage use cases without copying nested
member-local records from the reference HTML.

Focused seed inspection on 15 November 2026 found and corrected an early
generation-range overlap that assigned 30 synthetic parent/child gaps under 18.
The corrected fixture has 418 known-year parent links, a minimum 18-year gap,
zero ancestry cycles, no underage account holders, no accountless people without
a steward and no invalid dated spouse age/order cases. It has 245 distinct display
names, 13 residence labels, 22 unknown birth years (13 uncertain-age children),
350 professional records and 245 people with multiple skills. These counts describe
constructed coverage, not community statistics.

Disposable, isolated database checks verified file-backed edit retention after
close/reopen, exact complete-baseline restoration after reset, and rollback of
records/businesses when an injected SQLite trigger interrupts reset. Newer-schema,
conflicting-schema, unmarked-existing-data and corrupt-file opens were rejected
without replacing existing data. Failed migrations rolled back schema changes.
All database handles released immediately, permitting deletion of the disposable
files on Windows. The helper and temporary files were removed. These checks cover
the database implementation; the HTTP and browser acceptance checks remain the
owning integration layer's responsibility, and no human cultural review is implied.
