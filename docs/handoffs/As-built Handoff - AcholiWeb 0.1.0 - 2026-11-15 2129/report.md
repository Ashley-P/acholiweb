# AcholiWeb 0.1.0 — As-built handoff

## Snapshot and purpose

**Cutoff: 15 November 2026, 21:29 Europe/London (GMT).** AcholiWeb is a provisional name for an experimental, locally runnable community-registry website. A reviewer can explore shared people and families, discover skills/businesses, change records under simulated account permissions, and review restricted-information requests. It is a functioning React interface connected to a persistent backend, with invented data throughout.

| Snapshot item | Inspected state |
| --- | --- |
| Application / seed / schema | 0.1.0 / 1.0.0 / SQL migration 1 |
| Repository | `E:/Projects/acholiweb`, branch `master` |
| HEAD | `3c64e9e5762ca911cd94c10a3ea103fb1b79768e` |
| Earlier baselines | Implementation `53fac5235ae0d34cfb33455c60a9f520a39bb293`; setup `3bf3abb` |
| Working tree | Tracked files clean; six pre-existing untracked reference/design inputs preserved: supplied HTML, supplied DOCX, glossary and ADRs 0001–0003. Ignored dependencies/build/scratch are verification/runtime material. |
| Runtime used for verification | Node 24.14.1, built-in SQLite 3.51.2; supported Node range `>=24.14.0 <25` |
| Locked libraries | React 19.3.1, Vite 7.3.8, Fastify 5.12.8, TypeScript 5.9.3, Vitest 5.1.0, Playwright 1.65.1, tsx 4.23.15 |

This report reconstructs the owning source and distinguishes earlier runtime results from fresh report-time inspection. The final application's source matches the source verified immediately before this snapshot. No source, configuration, assets, existing documentation or user database was changed for this handoff. No hosting, real participants, payment service or authentication integration exists in this milestone.

## Starting and understanding the demonstration

With Node installed, `npm ci`, `npm run build`, then `npm start` serve the built interface and API at `http://127.0.0.1:3001`. Installing Chromium with `npx playwright install chromium` is needed for browser checks, not ordinary use. `npm run dev` starts Vite on 5173 and Fastify on 3001 without opening windows. Downloads need internet; ordinary operation uses local resources. The default listener is loopback. `DB_PATH`, `PORT` and `HOST` can override runtime defaults; the development proxy expects backend port 3001. Sources: `package.json`, `src/server/main.ts`, `scripts/dev.mjs`, `vite.config.ts`.

The deterministic baseline contains **500 people, 101 accounts and 68 businesses**, explicit family links, professions and three request examples: pending minor identity, approved email and denied phone. There are 20 hand-written scenario people and 48 ten-person groups. Names are independent of relationship links; repeated names do not merge identities. Contact fixtures use `people.example.test` and `DEMO-` numbers. Typed place suggestions distinguish districts from namesake cities and include diaspora locations. These are invented distributions, not population or cultural findings. Source: `src/server/seed.ts::peopleAndAccounts/seedDatabase`.

The initial reviewer is Henry Otim (`a-review`), a subscriber with multiple current/past spouses and an adult child. Other prepared perspectives are Grace Atim (`a-steward`), Alex Okello (`a-admin`), Ruth Akello (`a-basic`) and Esther Lawino (`a-requester`). The selector also exposes ordinary member accounts. Switching changes the acting account and returns to Overview; local storage remembers that account across reloads. It does not authenticate the human operator. Sources: `src/client/App.tsx::initialActor/switchActor`, `Registry.bootstrap`.

## People, accounts and authority

People & families supports case-insensitive substring search over visible name, residence, home area and skills, with an optional “Records I can edit” filter. Birthplace and contact values are not search keys. The browser initially displays 30 records and adds 30 per Show more; the server returns the full matched collection. Anonymous protected records appear when unfiltered but do not match text searches.

A profile contains general information, contact/professional details and its family explorer. Add person creates one shared identity, with a required flexible display name and optional birth year, child marker, residence, home area, birthplace, email and phone. Name components, surnames and clan fields are absent. The creator becomes steward. Editors validate lengths, year range and email format; empty details remain unrecorded rather than generating inferred facts.

| Operation | Actual authority |
| --- | --- |
| Edit a person | Their linked account; otherwise their designated steward; administrator can correct either |
| Create person/account | Any valid acting account, subject to input and identity visibility checks |
| Link an existing accountless person | One account per person; protected identity must be visible to the actor |
| Reassign stewardship | Administrator only, accountless records only |
| Add/remove family link | Control over **both** endpoints, or administrator |
| Edit profession | Person authority **and** acting subscriber flag |
| Create/edit business | Subscriber; edits additionally require manager or administrator |

Creating an account offers two paths: link an existing accountless person without duplicating them, or create a person and account together transactionally. The new account is neither administrator nor subscriber. Linking clears stewardship and transfers record control to the new account; the UI immediately switches to it. Visible accountless adults can be linked without a verified claim or approval process. This consequential shortcut is deliberate. Person/account IDs, rather than names, carry identity.

Sources: `src/server/registry.ts::controls/personInput/createPerson/updatePerson/createAccount/steward`, `src/client/People.tsx`, `Editors.tsx::AccountEditor`, `migrations/001-initial.sql`.

## Shared family relationships

The explorer fetches the selected person's neighborhood within **two relationship steps**, walking parent and spouse links in either direction. It groups grandparents derived through parents, parents, the selected person and current/past spouses, children, and other nearby connections. Selecting a person recenters the profile and neighborhood. This is a grouped card explorer, not a complete global pedigree or geometric graph editor. Missing links mean “not recorded,” not “no relative.”

Add relationship connects an existing shared person as parent, child or spouse. Create an incomplete person first for an unlisted relative. Parent links remain current; spouse links may be current or past, with optional dates. Several current spouses are supported; children do not require a marriage. Removal confirms intent and deletes only the link. Direct-link controls explain the need for authority over both people; unauthorized additions retain the form and display the backend rejection.

The server rejects self-links, duplicate parents/spouses, ancestry cycles, impossible dates, current links with end dates, parents not older than known-year children, and spouses who are minors or direct ancestors/descendants. Adding ancestry is transactional and checks that it does not invalidate existing spouses. Later age edits also cannot invalidate spouse or parent chronology. An unknown-age person added as a child is marked as an uncertain-age child; unknown-age spouse records require established adulthood before such a link. Sources: `Registry.addRelationship/deleteRelationship/family/updatePerson`, shared `ancestry` query; `People.tsx::FamilyExplorer`, `Editors.tsx::RelationshipEditor`.

## Restricted disclosure and request decisions

Permissions are enforced in backend response projections, not merely hidden UI controls. Email, phone and minor identity are independent fields. Controllers see their records; other accounts need a named approved grant for each restricted field.

Age uses the current UTC year. A known birth year is treated as minor while `currentYear − birthYear <= 18`, conservatively retaining protection throughout the 18th-birthday year. With no year, the explicit child marker determines protection. Clearing that marker without adult-year evidence is rejected for a previously protected record. Adult descendants are discoverable; being someone's child does not conceal every generation indefinitely.

Without identity access, the person projection retains their ID, editability and restricted-field list, substitutes **Private minor**, hides their account association, and omits birth year, places, skills and availability. Family relationship structure and anonymous IDs remain visible. Separate granted email/phone can still be returned even when identity is hidden. Account labels are similarly sanitized. Professional discovery excludes hidden identities; personal chart breakdowns exclude them; businesses whose manager identity is hidden are excluded for that actor. This is restricted disclosure within a demo actor system, not anonymity against the computer operator.

From a profile, Request access sends one field, person, named requesting account and a required reason of up to 500 characters. The request inbox separates “For my decision” from “My outgoing requests.” The person controller or administrator decides:

| Existing state | Permitted transition / effect |
| --- | --- |
| No request | Create pending; no grant |
| Pending | Approve or deny; duplicate pending request rejected |
| Approved | Grant that named actor that field until revoked |
| Approved → revoked | Remove that grant; other fields unaffected |
| Denied/revoked | Re-request reuses the same request record, updates reason and returns to pending |

Already-accessible fields cannot be requested. Decisions against the wrong current state are rejected with a refresh message. Request lists include the actor's outgoing records and requests they control; these are mutable local state, without expiry, notification delivery or a historical consent ledger. Sources: `Registry.isMinor/granted/project/account/requests/createRequest/decideRequest/businesses/insights`, `src/client/Requests.tsx`.

## Skills, businesses and subscription

Every member can browse professional records and businesses, search them and filter “Available now.” Professional discovery requires at least one saved skill; availability is a boolean. Skills are comma-separated in the editor, stored as a deduplicated array of up to 20 entries, each up to 80 characters. A blank array clears the discoverable professional profile.

A business has one managing account, name, category, location, optional plain-text description up to 10,000 characters and availability. An account can manage several businesses. Shared editing, credentials/CVs and availability calendars are absent. Category suggestions share the seed's twelve labels through `src/shared/catalogue.ts::BUSINESS_CATEGORIES`; custom category text remains valid and can create separate chart groups.

The simulated subscription flag can be changed for self, or by administrator. It gates professional/business creation and editing on the backend, including administrator writes when their subscription is off. Turning it off preserves saved data and read access in My saved work; the UI disables edit/create actions and explains why. Family work and consent decisions remain free. Business search covers name, category, location, description and manager label; professional search uses the person search fields. The client initially shows 24 results, adding 24 per action. Sources: `Registry.subscription/professional/createBusiness/updateBusiness/businesses`, `Work.tsx`, `Editors.tsx::BusinessEditor`.

## Visualisations and connected updates

The three implemented purposes are recenterable family exploration, residence versus home-area comparison, and skills/business breakdowns. Overview bars come from current actor-visible persisted records, sort by count then label, and show raw counts. A multi-skilled person contributes to multiple skill bars. Empty geography is grouped as “Not recorded.” These counts are not estimates of a real population.

Selecting a residence/home-area bar opens People with an **exact equality facet** for that field. Selecting a skill opens the professionals tab with exact array membership; selecting a sector opens Businesses with exact category equality. Chart navigation clears text search; clear-filter controls remove the facet. Work-tab switching also clears its facet. Search and availability can further narrow these views. Mutations increment a client revision and refetch affected resources so saved changes feed discovery and aggregates. There is no live cross-tab event stream; a separate session may need reload. Sources: `Registry.insights`, `Overview.tsx::Bars`, `App.tsx::changed`, `People.tsx`, `Work.tsx`.

## Storage, API and recovery

React components use same-origin JSON `/api` requests carrying `x-actor-id`. Fastify validates actors, inputs and mutations and delegates authority, queries and disclosure to `Registry`. Shared contracts define response shapes. SQLite tables store people, optional unique accounts, relationships, professions, businesses, requests and metadata. The backend is the source of truth; local storage holds only the selected actor. In-memory UI holds navigation, filters and unsaved drafts. Sources: `src/client/api.ts`, `src/shared/contracts.ts`, `src/server/app.ts`, `registry.ts`, `migrations/001-initial.sql`.

Ordinary startup creates the local database directory/file if needed, applies ordered SQL migrations transactionally, rejects a schema newer than supported, and seeds only when baseline metadata is absent and people are empty. Existing unrecognized populated state is rejected rather than replaced. `data/acholiweb.sqlite` persists across normal restarts.

File-backed access requires local WAL, FULL synchronization and an exclusive owning connection. One backend serves multiple browser clients; a second backend or external SQLite connection is blocked until it closes. UNC paths are rejected. Stop the backend before inspecting or copying database files; active WAL may include companion files. SQLite runs synchronously on the backend event loop. Historical E: write-latency failures motivated this measured connection/journal policy; the physical storage cause and hardware power-loss behavior were not established. Sources: `database.ts::openDatabase/transaction`, `docs/verification/sqlite-write-latency.md`.

Reset is an administrator-only action requiring literal `RESET`. One transaction replaces **all** mutable tables with baseline 1.0.0: people, accounts, stewardship, links, professions, businesses, subscriptions and requests/grants. Failure rolls back. There is no undo. Experimental accounts disappear; a tab remembering one can use the offered original-review-identity recovery. Reset is never normal startup. Sources: `Registry.reset`, `database.ts::resetDatabase`, `Editors.tsx`.

Forms preserve entered values on failed saves, show an error, disable controls while saving and guard unsaved navigation/dialog closure. Saved notices last six seconds. Resource failures offer Retry/reload. Native dialogs use modal focus and restore previous focus when closed. API errors use explicit messages for validation/authority and a generic server-failure message; API responses are no-store. Mutations with an Origin header require a matching local HTTP origin. These checks do not turn the header-based actor into authentication. Sources: `ui.tsx::Modal/MutationForm/State`, `App.tsx::guard`, `app.ts::createApp`.

## Rendered interface evidence

The following are **fresh final verification captures from 21:26 on 15 November**, inspected as saved pixels while preparing this report. Desktop viewports are 1440×1000 and mobile 390×844; images are full-page, so image heights differ. All fixtures are invented. Test-mutated states are identified below. No visible browser was opened. CSS uses local system fonts, serif headings, a dark teal navigation rail, cream surfaces, green/gold bars, initials and CSS-drawn connection artwork; there are no integrated photographic/game asset packs. Source: `src/client/styles.css`, `ui.tsx`, `Overview.tsx`.

![Desktop overview](screenshots/overview-desktop.png)

*Henry Otim, desktop Overview: baseline counts, place/skill/sector bars and scenario switching. The chart note distinguishes visible and protected people for this actor.*

![Family explorer](screenshots/family-desktop.png)

*Henry Otim, desktop own profile: self-edit controls, derived grandparents, two current spouses, one past spouse and an adult child. Shared cards support recentering.*

![Mobile overview](screenshots/overview-mobile.png)

*Henry Otim, 390×844 viewport: stacked charts and cards; navigation scrolls horizontally within its strip. Main-document overflow was checked in the representative browser journey. Small labels and long-page density remain matters for human review.*

![Restricted person after grant revocation](screenshots/private-family.png)

*Esther Lawino, desktop, after test approval then revocation of p005 identity: anonymous identity and family node restored, contacts separately restricted. This is a modified request state, not untouched seed.*

![Outgoing request states](screenshots/requests.png)

*Esther Lawino, desktop outgoing requests: a denied test-created phone request, seeded approved email and now-revoked identity request. Visible notices reflect the test's latest action.*

![Saved records without subscription](screenshots/businesses.png)

*Ruth Akello, desktop My saved work after subscription off: test-edited skills and test-created E2E Review Studio remain readable; write buttons are disabled. The extra business is a test mutation, not part of the 68-business seed.*

## Verification and current limits

The runtime results below preceded this report; they were **not rerun during packaging**. Report-time work freshly inspected source, repository status, final saved pixels and archive contents. Relevant unchanged code had already been checked, so another full suite was unnecessary.

| Evidence | Result and boundary |
| --- | --- |
| Complete pre-review `npm run check` | Typecheck, 18 integration checks, build and 10 headless journeys passed |
| Post-review affected checks | Typecheck/build and 17 API/lifecycle checks passed; unchanged development-proxy test had already passed |
| Final Playwright | All 11 headless journeys passed in 25.0 seconds, including category suggestion/grouping regression |
| Independent review | Three P3 Standards duplication observations resolved and rechecked; zero Spec findings; zero remaining findings |
| Actual failure history | Origin guard, uncertain-age privacy, spouse/ancestry integrity, query validation, sector routing, proxy Host and exclusive ownership had observed red-to-green regressions; disk-latency failures were diagnosed and corrected without relaxing FULL sync or assertion timeouts |
| Render checks | Representative desktop/mobile geometry, no main-document overflow, dialog focus restoration and zero uncaught errors; agent observation only |

Tests used isolated databases, never the default user database. Initial dependency/tooling and incorrect fixture assumptions are recorded separately from product regressions. Small evidence copies are bundled in `evidence/completion.md` and `evidence/code-review.md`; detailed original records are `docs/verification/backend-tdd.md`, `browser-and-launch.md` and `sqlite-write-latency.md`. These documents report historical checks, not a fresh execution log for this handoff.

**Confirmed implemented limits:** password-free actor choice and unverified account claims; conservative year-only ages; synchronous single-owner local SQLite; free-text categories and no automatic identity matching. **Deliberately unimplemented:** hosting, production authentication/payments, real notifications, grant expiry/history, staff HR, BOQ/files, AI/voice, shared business editing and calendars. **Unverified:** real-world data use, security/accessibility certification, screen readers, human task success, aesthetics, cultural/naming validity and power-loss resilience. No unresolved source defect was established by this bounded inspection; passing checks and review do not establish those acceptance criteria.

Focused pending human assessment is whether reviewers can find a person, understand authority, recenter family, distinguish identity/contact grants and retain saved work after subscription off without guidance. Expected behavior is described above; keyboard/screen-reader announcements and small mobile labels require human assessment. Local cultural review must assess whether the invented naming/place presentation communicates its limits. No human acceptance is claimed.

## What You Need to Know Before Designing AcholiWeb Further

Users can already create/link accounts, maintain authorized shared identities and family links, request and decide individual disclosures, edit subscriber professional/business records, drill into real persisted aggregates, restart without losing changes and explicitly reset the complete synthetic seed. Core decisions live in the accepted local-prototype handoff and ADRs: shared people are distinct from accounts; account holders, stewards and administrators own different authority; access is named and field-specific; adult descendants remain discoverable.

The implemented decision logic is deterministic server validation/projection and SQL state, with two-hop family traversal and current-year age handling. There is no AI, inferred kinship, identity verification, payment processing or automatic consent expiration. Evidence supports connected workflows, restart/reset integrity, actor-specific omission and review clearance. It does not certify usability, cultural fit or production readiness.

The key rough edges are deliberate demo account claims, conservative age disclosure, mutable nonhistorical requests, exact free-text grouping, long mobile pages and one synchronous database owner. No application work was underway at this snapshot. Human visual, usability, accessibility and cultural acceptance remain open. The supplied HTML v0.8 and SRS v0.3 are reference material; the accepted reduced prototype decisions govern what exists. Do not infer production features, real population evidence or a future delivery commitment from the polished interface.

## Bundled evidence

- [code-review.md](<evidence/code-review.md>)
- [completion.md](<evidence/completion.md>)
