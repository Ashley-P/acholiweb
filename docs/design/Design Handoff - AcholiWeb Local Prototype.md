# Design Handoff — AcholiWeb Local Prototype

## Objective

Implement a locally runnable, interactive AcholiWeb prototype for stakeholder feedback. Build a working backend populated with **500 varied synthetic people**, persistent shared records, useful review accounts and three initial visualisations.

The user approved this scope and implementation delegation on **15 November 2026**. Proceed in **Delivery mode**: implement and verify the agreed work without repeating the design interview.

This is an experiment undertaken on behalf of a prospective product owner. It is unlikely to become the final product. Prioritize useful interactions, connected workflows and rapid iteration. Document shortcuts, their consequences and the work needed to restore fuller behavior.

## Project context and starting state

- **Repository:** `E:\Projects\acholiweb`
- **Obsidian vault:** `docs/`
- **Project documentation:** `docs/`

Read the repository instructions and existing documentation before changing technical files:

- [AGENTS.md](<../../AGENTS.md>) ([open local file](file:///E:/Projects/acholiweb/AGENTS.md))
- [GLOSSARY.md](<../../GLOSSARY.md>) ([open local file](file:///E:/Projects/acholiweb/GLOSSARY.md))
- [Project entry note](<../AcholiWeb - MOC.md>)
- [Project Direction](<Project Direction.md>)
- [Approved Scope Review](<Scope Review.md>)
- Existing decisions under `E:\Projects\acholiweb\docs\adr`

Two supplied files are **reference material**:

- [HTML prototype v0.8](<../../Acholiland_Development_Resources_v0.8.html>) ([open local file](file:///E:/Projects/acholiweb/Acholiland_Development_Resources_v0.8.html)) — `E:\Projects\acholiweb\Acholiland_Development_Resources_v0.8.html`
- [Requirements document v0.3](<../../Acholiland_Digital_Resource_Platform_SRS_v0.3.docx>) ([open local file](file:///E:/Projects/acholiweb/Acholiland_Digital_Resource_Platform_SRS_v0.3.docx)) — `E:\Projects\acholiweb\Acholiland_Digital_Resource_Platform_SRS_v0.3.docx`

Supporting research is also available:

- [Acholi context and synthetic-data research](<../research/Research - Acholi Context for Synthetic Data.md>)
- [Local stack research and verification limits](<../research/Research - Local Prototype Stack.md>)

Use their useful UI/UX ideas and field descriptions. The accepted requirements in this brief take precedence over their assumptions, architecture and broader scope. Navigation, forms and workflows may change substantially, with explanations recorded for deliberate departures.

At handoff preparation, no application scaffolding, package manifest or verified project build/test commands existed. The HTML uses inline CSS/JavaScript, browser-local state, sample directories and simulated workflows.

Git was initialized on `master` with setup commit `3bf3abb`. Documentation changes and untracked reference files remain. Inspect the current state again; preserve existing references and unrelated user work. This handoff contains no instruction to commit, publish or push.

## Approved architecture

Use:

- **TypeScript**
- **React and Vite** for the interface
- **Fastify** for one local backend
- **File-backed SQLite through Node's built-in `node:sqlite` module**
- **Explicit SQL migrations**
- **Vitest** for focused domain/API checks
- **Headless Playwright** for complete browser journeys

The backend owns persistence, searches and permission decisions. Screens and visualisations must use the same persisted records.

Node `v24.14.1` and npm `11.11.0` were available during preparation. A basic in-memory SQLite query passed. Application dependencies, file-backed persistence and full-stack compatibility remain unverified.

The installed SQLite API is experimental and synchronous. The user accepted this prototype shortcut. Keep database access behind a small module and document when a different driver or concurrency approach would become necessary.

Keep runtime operation local without compulsory cloud services or paid runtime dependencies. The reference's independently deployed services are unnecessary for this milestone.

## Implement now

### People, accounts and review scenarios

Maintain these distinctions:

- A **Person** represents an individual in the registry.
- A **Member account** lets a person participate in the application.
- A person may exist without an account.
- Family relationships reference shared people, rather than separate copies inside each account.

Provide efficient account creation with two paths:

1. Link an existing person who has no account.
2. Create a new person with minimal details and an associated account.

Clearly distinguish account-bearing people, person-only records and curated review accounts.

Provide password-free switching between demo identities, including a demo administrator. This simulates the acting account; it does not authenticate whoever operates the computer.

Seed clearly labelled review scenarios, including:

- An account linked to a person with multiple spouses.
- An account that stewards relatives' records.
- Additional fixtures needed to exercise permissions, subscriptions and the selected journeys.

The baseline contains **500 people**, not necessarily 500 accounts. Choose the account distribution and scenario fixtures within these requirements.

### Registration and shared families

Implement registration, person/family editing and member discovery.

Support:

- Explicit parent–child relationships.
- Multiple current and past spouses.
- Optional relationship dates.
- Unknown or incomplete relatives.
- Children without a recorded marriage.
- Grandparents derived through parent relationships.

Apply meaningful integrity validation to shared relationships. Choose schema and validation details within the approved model.

Use a minimal field set drawn from the references that supports the selected journeys and visualisations. Flexible name inputs and optional/incomplete information are delegated design choices; avoid forcing one naming tradition onto every person.

### Record control

Apply these rules in the backend:

- An account-linked person controls their own record.
- A person without an account has a designated **record steward**, initially the creator.
- The demo administrator may correct records and reassign stewardship.
- Relationship changes involving a record outside the acting account's editing authority require the demo administrator.

Formal disputes and collaborative edit proposals are deferred.

### Restricted information and requests

Restrict:

- Email.
- Phone.
- Minor identities.

For this prototype, a minor is a person **under 18**. Keep uncertain-age child records restricted until adult status is established. Adult names remain discoverable to members, including adults who appear as someone's child in a family tree.

Implement named requests for specific restricted information:

- The account holder or steward approves or denies.
- Approval grants access only to the requesting account.
- Approval can be revoked.
- Use anonymous placeholders for hidden minors.

Enforce these rules across directories, searches, family graphs and API responses. Restricted values must be absent from unauthorized responses and derived views, rather than merely hidden by the interface.

Automatic grant expiry is deferred.

### Skills, businesses and subscriptions

Support:

- Several skills/professions per person.
- Several businesses per managing account.
- One managing account per business initially.
- Simple yes/no availability.
- Searchable member-facing professional/business discovery.

Simulate subscription using an account flag:

- Professional/business creation and editing require subscriber entitlement.
- All member accounts may browse.
- Population/family editing and consent decisions remain free.
- Turning subscription off preserves access to the member's own saved professional/business records.

Implement no payment integration.

### Initial visualisations

Provide three useful starting views:

1. A **person-centred family explorer**, beginning around a selected person.
2. A **current residence versus ancestral/home-area overview**.
3. **Skills/business breakdowns**.

Choose appropriate chart/graph libraries, layout and interactions. These choices are delegated within local operation, the accepted permissions and the selected purposes.

Use enough dataset variation that the views reveal meaningful differences. Changes to records must feed through to relevant views. Further ambitious visualisation experimentation comes after the prototype works.

### Persistence and complete reset

Ordinary startup must preserve edits.

Provide a clearly identified, confirmed **Reset demo** action restoring the versioned original baseline, including:

- People and relationships.
- Accounts and stewardship.
- Businesses and professional data.
- Requests and grants.
- Other mutable demo state.

Make generation/reset repeatable. Choose the seed mechanics and stable identifiers needed to achieve that result.

Per-action undo and historical versions are deferred.

## Synthetic data requirements

Use invented people, businesses and details throughout. Keep the demonstration clearly labelled as synthetic.

Read the [Acholi context research](<../research/Research - Acholi Context for Synthetic Data.md>) before building the generator.

Relevant context:

- Acholi regional anchors include Agago, Amuru, Gulu, Kitgum, Lamwo, Nwoya, Omoro and Pader. Distinguish cities/towns from their namesake districts.
- Documented name components include examples such as Otim, Atim, Okello and Akello. The research supplies a bounded starter pool and its limitations.
- A universal inherited-surname rule is unsupported.
- Main users are expected to be Acholi, with worldwide diaspora connections. Spouses and other family members may use different naming traditions.
- Names must not determine ethnicity, nationality or kinship.

Create varied connected families, generations, residences, skills, businesses, availability and profile completeness. Include repeated names and incomplete records as useful cases. Represent relationships explicitly.

Choose fictional distributions to exercise the application. Do not present them as demographic estimates, copy complete real identities or claim that the generator is culturally representative.

## Delegated authority

You may decide independently:

- File/module layout.
- Relational schema details consistent with shared person identities.
- Migration and deterministic generation mechanics.
- Minimal reference-derived fields and flexible name entry.
- Ordinary validation and query/index choices.
- Responsive, accessible UI composition.
- Chart/graph libraries and layout.
- Scenario fixtures and focused verification procedures.

Preserve the accepted product rules, data ownership, local operation and bounded scope.

If inspection reveals a newly consequential unresolved choice, explain its impact, options and recommendation before committing to that decision. Continue independent authorized work while awaiting an answer. Do not turn routine implementation choices into repeated approval gates.

Preserve useful working functionality between implementation milestones where practical. Choose the internal coding sequence.

## Document for later

Maintain a clear record of:

- Further visualisation exploration after the initial prototype.
- Shortcuts actually implemented, their effects and restoration work.
- Changes from the reference UI, workflows and architecture, including reasons.
- Work required before real authentication, real participants or hosted operation.
- Limitations of the experimental synchronous SQLite driver.
- Deferred reference features without presenting them as approved future delivery commitments.

Keep proposed, accepted, implemented and verified states distinct.

## Out of scope

Exclude:

- Real personal data.
- Production authentication or identity verification.
- Hosting, publishing and live payments.
- BOQ/project document libraries.
- AI/voice support.
- Internal staff HR.
- Shared business editing.
- Date-based availability calendars.
- Collaborative edit proposals and formal disputes.
- Automatic grant expiry.
- Per-action undo and historical versions.
- Speculative infrastructure for distant features.

Basic demo administrator controls remain in scope.

## Acceptance and verification

Demonstrate the following with appropriate focused checks:

1. **Local operation:** documented setup launches the UI and backend with persistent storage.
2. **Repeatable baseline:** generation/reset produces 500 synthetic people with connected families and useful review scenarios.
3. **Account workflows:** create accounts through both paths and switch between labelled identities.
4. **Connected data:** authorized edits update searches, directories and relevant visualisations.
5. **Persistence:** file-backed changes survive a normal application restart.
6. **Record authority:** self/steward/admin rules and cross-record relationship boundaries work.
7. **Disclosure:** separate requester and approver identities can exercise approval, denial and revocation; unauthorized API responses and derived views omit restricted values.
8. **Subscription:** demonstrate subscriber/non-subscriber behavior and retained access to owned saved records.
9. **Family integrity:** shared relationships remain consistent and meaningful invalid cases are rejected.
10. **Reset:** experimental edits and newly created accounts disappear when restoring the same original baseline.
11. **Visualisations:** all three selected purposes work with persisted data and respect visibility rules.

Run focused automated domain/API checks and headless end-to-end journeys. Native/browser checks must run hidden or offscreen to preserve the user's focus; obtain agreement before visible testing.

Report automated results, browser/manual inspection and unverified areas separately. Passing checks does not establish human usability, aesthetic acceptance or cultural representativeness.

## Documentation and delivery

Reuse the existing repository glossary, ADRs and Obsidian project documentation. Keep them consistent with implemented decisions.

Provide verified setup, launch and reset instructions; record reference departures and implemented shortcuts. Update `AGENTS.md` with real working commands once established.

Complete the bounded prototype and report what works, the verification evidence, known limitations and what remains for user review.
