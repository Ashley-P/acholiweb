# AcholiWeb 0.3.0 — as-built handoff

## Snapshot and purpose

AcholiWeb is a locally runnable community-registry experiment for stakeholder feedback. A reviewer can switch between invented member identities, maintain shared people and family connections, discover skills and businesses, and try account-specific information sharing and relationship consent. It is a working local application with a persistent backend. It is not a census, a verified membership service or a hosted deployment.

| Snapshot item | Assessed state |
| --- | --- |
| Assessment | 16 November 2026, Europe/London (GMT/UTC); fixed final source cutoff 02:11 GMT |
| Application / seed / schema | Application 0.3.0; deterministic baseline 1.0.0; SQLite schema 2 |
| Repository | `E:/Projects/acholiweb`; branch `master` |
| Inspected baseline | `9b8e22af764daac6caa5ee4e6ef23633245e3be4` — development verification/runtime tooling |
| Delivered commits | Feature `41903b8be9f5a5695037d4b4ba0e73dad009b8d1`; final HEAD `596076b7e54c2fbf731214df63aa6dc9965c3c67` (glossary pointer follow-up) |
| Working-tree basis | Final delivered difference is 38 files against the baseline. No tracked uncommitted changes remained at the delivery owner's final check; six original untracked supplied-reference/domain files remain preserved. This assessment began on the staged implementation and rechecked the final changed proposal projection/response behaviour. The baseline commit alone does not contain the new consent implementation. |
| Toolchain observed | Node 24.14.1, npm 11.11.0; project requires Node >=24.14.0 and <25 |
| Interface and server | TypeScript, React 19, Vite 7, Fastify 5, Node's built-in synchronous SQLite driver; Vitest and headless Chromium/Playwright |
| Assessment boundary | Read-only product assessment. No user database access, reset, server launch, port use or visible application testing was performed for this report. Existing captures and delivery verification were examined/reported separately below. |

Version owners: `package.json`; `src/shared/contracts.ts` (`APP_VERSION`, `BASELINE_VERSION`); `src/server/database.ts` (`migrations`). Versions identify application/data formats, not proof that a currently running server or built interface matches a particular commit.

The accepted original scope is recorded in the vault document **Design Handoff — AcholiWeb Local Prototype**. The approved 16 November follow-up is recorded in `docs/consent-delivery-brief.md` and ADR 0005. These extend the older administrator-only cross-controller family policy with proposals and explicitly escalated corrections. The supplied HTML v0.8 and Word SRS v0.3 are references, not the running application or a complete delivered feature list. The implemented application has a smaller field set, shared relational people, focused task navigation and a real local backend; it does not execute the reference HTML's browser-local simulation.

## What a reviewer can do

The interface starts at Overview using the last selected demo actor stored in this browser's local storage, otherwise Henry Otim (`a-review`). Its persistent navigation contains Overview, My profile, People & families, Skills & businesses and Requests; only the administrator sees Demo administration. A synthetic-data badge and local-prototype labels remain visible.

The identity selector lists curated review scenarios separately from other member accounts. Changing identity changes the actor sent to the backend. While on My profile it stays on that section and loads the new actor's own person. Switching elsewhere returns to Overview. Following a family node recentres on that person's profile under People & families; opening one's own person routes to My profile. Navigation state and drafts are in memory, rather than URL-addressable routes.

Successful saves increment a client revision so affected resource hooks refetch and show a short success message. Requests that fail show an error. Resource failures offer a reload; a stale identity removed by a reset has a specific route back to the original review identity. The application does not poll for changes from another tab or push real-time notifications. Another tab's changes are not guaranteed to appear until a relevant refetch or reload.

Owners: `src/client/App.tsx` (`initialActor`, `switchActor`, `openPerson`, `changed`, `guard`); `src/client/api.ts` (`request`, `useResource`); `src/client/ui.tsx` (`State`, `MutationForm`). These behaviours are source-inspected; representative save, switch and failure journeys are also covered by the existing browser suite.

## Synthetic community and record ownership

The complete starting baseline has **500 invented people, 101 member accounts and 68 invented businesses**. It combines 20 explicit review people with 48 groups of ten. Most people do not have an account. Person IDs are stable seed identifiers such as `p001`; subsequently created records receive generated UUID-based IDs. Repeated display names are deliberate, so names are not identifiers and do not establish family connections.

| Curated actor | Starting purpose |
| --- | --- |
| Henry Otim, `a-review`, person `p001` | Subscriber with two current spouses, a past spouse, adult child, parents and derived grandparents |
| Grace Atim, `a-steward`, `p002` | Subscriber maintaining accountless relatives, including a minor, an uncertain-age child and an adult |
| Alex Okello, `a-admin`, `p003` | Subscriber administrator able to correct records, reassign stewardship and reset the complete demonstration |
| Ruth Akello, `a-basic`, `p004` | Non-subscriber retaining readable saved skills and businesses |
| Esther Lawino, `a-requester`, `p008` | Subscriber exercising requests to a separate approver, with an international spouse |

The three baseline access requests are a pending identity request for `p005` by Esther, an approved email request for Grace by Esther, and a denied phone request for `p007` by Ruth. Schema 2 expresses the approved email access as an explicit named grant. New family/business proposals and associations start empty; demonstrations in screenshots add isolated fixtures to exercise them.

People have a flexible required display name, optional birth year, uncertain-child flag, residence, ancestral/home area, birthplace, email and phone. Residence/home/birthplace are independent free-text labels with place suggestions. They are not coordinates or a full geographic catalogue. Seed suggestions distinguish Acholi districts from Gulu City and Kitgum Municipality, and include Kampala and UK residences. Contacts use reserved `.test` addresses and `DEMO-NNNN` phone strings. Businesses have explicit Demo names. The name pool and constructed distributions do not establish ethnicity, clan, nationality, cultural representativeness or community demographics.

The backend's control rule is: an account controls its linked person; an accountless person has a designated steward; an administrator can edit any person. Creating a person makes the acting account its steward. Only an administrator can reassign stewardship, and an account-linked person's control cannot be reassigned as stewardship.

Create account offers two paths: link an existing visible accountless person, or create a new minimal person and account together. A person can have only one account. Creation transfers control to the new account and clears the old steward. The UI immediately switches to the new member. Linking is intentionally not identity-verified and does not require the previous steward's claim approval. Existing explicit grants survive account creation or steward reassignment; pending decisions use the current controller, and a former steward loses automatic control-based information access. There is no inherited-grant onboarding review screen.

Owners: `src/server/seed.ts` (`peopleAndAccounts`, `seedDatabase`); `src/server/registry.ts:51` (`controls`), `personInput`, `insertPerson`, `createAccount`, `steward`; `src/client/Editors.tsx` (`AccountEditor`). Counts follow seed construction and existing integration assertions; this assessment did not inspect the user's mutable database.

## Disclosure and named information access

Email, phone and protected identity are separate categories. A controller or administrator receives automatic access to controlled records. Other accounts need a grant for email or phone. Known adult names and basic profile details are member-discoverable without an identity grant. Being someone's child in a family graph does not by itself hide an adult.

Age handling is deliberately coarse and conservative: the server hides identity when the current UTC year minus birth year is **18 or less**. A year-only record therefore remains restricted throughout its eighteenth-birthday year. For an unknown birth year, the uncertain-child flag controls identity restriction. A previously child/restricted record cannot simply clear that flag while its year remains unknown; an established adult year is required. Seed ages use fixed birth years and will change classification as calendar years pass; startup never rewrites the fixture birthdays.

For an unauthorized protected identity the person projection returns `Private minor`, hides account identity and omits birth year, places, skills and availability. It retains a person ID and the shape of recorded family connections. Thus this is identity/field minimisation, not concealment that an anonymous person or relationship exists. Email and phone access are evaluated independently even when identity stays protected. Hidden identities cannot match name/place/skill searches and do not contribute to personal location/skill breakdowns. Professional discovery excludes them; businesses with a hidden manager identity are also omitted from ordinary discovery. Backend labels in requests, proposals and updates are projected for the current actor rather than copied as unrestricted names.

The information-request popup lets an actor choose one or several currently restricted fields for one person and supply one required reason. Submission is transactional: its per-field requests share a bundle ID and reason. The controller can approve or deny each field separately. Approval creates account-specific access; one approved field does not reveal another field. A bundle remains one actionable item while any field remains pending. Existing pending requests for the same person/requester/field are rejected; after denial or revocation that request row can be reused for an explicit new request. This mutable state is not an immutable request-event ledger.

Share information lets a controller proactively select a named recipient and eligible information categories. A separate review step displays the exact person, recipient, IDs and fields before Grant access. The backend rejects an already-accessible selected field rather than silently granting only part of the selection. Saving creates explicit grants, marks matching pending requests approved and adds an in-app recipient update. There is no public link, automatic expiry or external message.

Shared access shows grants received by the actor and grants over records the actor controls. A controller can revoke an individual field, recipient group, person/field group or all grants over one stewarded person. Every revocation action previews the exact active grants. **Revoke all access to my information** selects only the acting account's own person; it does not expand to stewarded people. The backend validates and revokes the supplied grant IDs atomically, rejecting mixed authority or changed/missing grants. Revocation does not remove legitimate controller access, deny pending requests or prevent a later request.

Owners: `src/server/registry.ts:54` (`isMinor`), `project`, `people`, `createRequest`, `decideRequest`, `createRequestBundle`, `createGrants`, `revokeGrants`, `insights`; `src/client/Editors.tsx` (`AccessRequestEditor`); `src/client/ConsentEditors.tsx` (`ShareEditor`); `src/client/Requests.tsx` (`preview`, `grantGroups`). HTTP journeys exercise disclosure, independent bundle decisions, retained grants, authority transfer and atomic refusal.

## Families: shared facts, proposals and corrections

Family relationships refer to the same shared person records. Parent-to-child links are directional and remain current; spouse links can be current or past, with optional start/end dates. Several current or past spouses are supported. A child does not require a recorded marriage. Missing people and missing links are shown as not recorded, rather than being fabricated or interpreted as proof that no relative exists.

The family endpoint collects the selected person's neighbourhood within two undirected relationship steps, then projects each person through the same privacy rules. The interface arranges grandparents, parents, selected person and spouses, siblings, children and other nearby connections. Grandparents are derived through recorded parent links. Siblings share at least one recorded parent, are deduplicated and exclude the selected person. Full/half sibling categories are not inferred. Selecting a node recentres the view; this is a bounded person-centred explorer, not an unrestricted pedigree canvas.

Add relationship opens a combined picker. The reviewer chooses parent, child or spouse, explicitly selects an existing record by search, or uses Add a new relative to enter a complete person form in the same popup. Name/place/skill search and visible IDs help distinguish repeated names; arrow keys, Enter and Escape are implemented. Existing candidates outside control indicate that approval is required. New-relative creation is one transaction with the link: validation failure or cancellation creates neither a stranded person nor an account. The creator stewards the new person.

When the actor controls both endpoints, additions/corrections apply immediately. When the actor controls only one endpoint, adding an existing person creates a proposal to the other current controller. A pending or declined proposal is not a canonical family link. The recipient can approve/decline; the current proposer-side controller can cancel a pending proposal. The decision card describes the exact proposed parent/spouse type, direction, status and optional dates using actor-sanitized names. Authority is recalculated when records gain accounts or stewardship changes. Approval reruns canonical integrity checks so a now-invalid proposal fails instead of publishing invalid facts.

The server rejects self-links, duplicate links, ancestry cycles, parents no older than a known-year child, spouse links for restricted/uncertain-age children, spouse links between ancestors/descendants, and ancestry edits that would make existing spouses ancestors/descendants. Optional dates are validated as dates, start cannot follow end, and current relationships cannot have end dates. Editing a person's age cannot invalidate existing parent chronology or spouse eligibility. Parent/child creation in the combined relative flow has no status/date controls. These rules are prototype integrity constraints, not a model of every family situation.

Ending a spouse relationship and correcting a mistaken link are different actions. Either endpoint controller can Mark as past spouse immediately after confirmation; the other controller gets an update and the canonical link remains with Past status. Correct connection instead supplies a required reason to delete an incorrect link. Across controllers, the link stays until the recipient agrees. A declined deletion can be explicitly escalated by the current proposer-side controller; only then does the administrator receive a resolution action. Explanations append with action labels, preserving a refusal alongside a later escalation note and administrator response. Approval removes the link, while refusal keeps it. Deletion checks the relationship against the proposal's saved snapshot and rejects a correction if that relationship has since changed. There is no automatic escalation or expiry.

Owners: `src/server/registry.ts` (`createRelative`, `insertRelationship`, `family`); `src/server/consent.ts` (`familyProposal`, `validateRelationship`, `endRelationship`, `recipient`, `decide`, `apply`); `src/client/People.tsx:66` (`FamilyExplorer`), `Profile`; `src/client/RelationshipEditor.tsx`; `src/client/RelativePicker.tsx`; `src/client/ConsentEditors.tsx` (`CorrectionEditor`). Existing public HTTP and browser journeys cover representative consent and family-integrity paths.

## Skills, businesses and associated people

All demo members can search professional profiles and businesses and filter Available now. A professional profile stores a deduplicated array of up to 20 free-text skills plus a yes/no availability flag. Business records contain required name/category, optional plain-text description (up to 10,000 characters), location and availability. Each business has one managing account; an account may manage several businesses. There is no calendar, qualification verification, detailed CV or separate public business-contact model.

Professional changes require authority over the person and the acting account's subscriber flag. Business creation requires that flag and makes the actor manager; editing requires manager/admin authority plus the acting subscription. The switch in the identity bar simulates entitlement without billing. Turning it off does not erase saved profiles or businesses; My saved work remains readable. Population editing and information/family consent do not require subscription. UI page limits initially display 30 people or 24 work items and expose Show more; the backend returns the matching arrays rather than paginating them.

An adult member can have an explicit association with a business, distinct from business ownership and from a personal professional profile. The member can propose their own association, or a manager can propose an eligible adult member. Eligibility requires a linked account and known year establishing an age difference greater than 18. Accountless people and uncertain/minor ages are ineligible. An optional job role is part of the proposal. Proposal and confirmation require the acting subscription. Neither an association nor family consent automatically grants personal email, phone or identity access.

After approval, the association starts **Hidden**, privately readable by the person and business manager. Only the person controls disclosure: Hidden, Named Associate (name without role), or Named role. Ordinary responses omit hidden/ended associations and omit the role at Associate visibility. Involved management views retain the agreed role. Revealing more requires subscription; preserving an existing disclosure level, hiding or reducing disclosure remains free. A manager cannot override this person-owned visibility.

Either party can propose a role change, with a subscription. The old role remains until the other party approves; a pending role is not the published role. Either party can end an active association without a subscription or the other's agreement. Ending hides it from ordinary listings, cancels pending role proposals and notifies the other side. Involved accounts retain ended records and proposal history. Changing a person's age to minor/unknown while an active association exists is rejected; the association must end first. Associations are visible on person profiles and expandable business cards, with management access in My saved work.

Owners: `src/server/registry.ts` (`professional`, `businesses`, `createBusiness`, `updateBusiness`, `updatePerson`); `src/server/consent.ts` (`eligiblePerson`, `associationProposal`, `roleProposal`, `associations`, `changeAssociation`, `apply`); `src/client/Work.tsx`; `src/client/Associations.tsx`; `src/client/ConsentEditors.tsx` (`AssociationEditor`). HTTP and browser checks exercise mutual confirmation, role privacy, subscription changes and free withdrawal.

## Requests centre, updates and administration

Requests brings information bundles and family/business proposals into one place. Its views are For my decision, My outgoing requests, History, Shared access and Updates, with type/status/field filters and access grouping by person or information type. The sidebar highlight/count means actionable access bundles plus actionable proposals or escalated administrator resolutions. Opening the page does not clear it; updates do not count as unread tasks. A partially decided bundle still counts once, rather than once per pending field. One current presentation inconsistency is source-confirmed and visible in the partial-bundle capture: For my decision with All statuses can retain completed information fields, including approved-field revocation controls, while completed proposals leave incoming decisions and are found under History. A pending-status filter narrows the access rows.

History is retained local workflow state, not a global administrator audit service. Access rows are visible to the requester and capable controllers/admins; proposal visibility is limited to its proposer, current involved controllers/recipient, and an administrator when its status is escalated. Administrator status alone does not expose every ordinary or completed family/business proposal. Explanations are optional for proposal responses and available during escalation, but there are no immutable versions or event timestamps in these workflow records. Updates are a persisted list of system messages with actor-sanitized labels; they have no read/unread state, external delivery or expiry.

The administrator's additional tools are correcting editable records, reassigning accountless stewardship and confirmed complete reset. Reset requires typing `RESET` and administrator authority. It atomically replaces all mutable demonstration state, including accounts/subscriptions, people, stewardship, family/professional/business data, requests, grants, proposals, associations and updates, with baseline 1.0.0. New accounts and experimental edits disappear. There is no undo. Ordinary startup never performs this reset.

Owners: `src/server/registry.ts` (`requests`, `inbox`, `reset`); `src/server/consent.ts` (`proposals`, `projectProposal`, `notify`, `updates`); `src/client/Requests.tsx`; `src/client/App.tsx` (administrator section); `src/client/Editors.tsx` (reset form); `src/server/database.ts` (`resetDatabase`).

## Visualisation and interface evidence

Overview contains registry/account/business totals, clickable bar charts for current residence and ancestral/home area, skills counts and business-category counts. Selecting a row opens the corresponding filtered directory. The personal charts use only identity-visible people for the current actor and state how many protected records are excluded. A person with several skills contributes to several skill counts. These charts describe the invented records, not population estimates; no map, geospatial inference or live demographic feed exists.

The interface uses a dark blue-green desktop navigation rail, off-white page surface, green actions, gold accents, serif display headings, system sans-serif body text, initials-based avatars and CSS-drawn decorative connections. There are no integrated person photographs or acquired art assets. Family cards and bar charts are rendered directly in React/CSS. At narrow widths the rail becomes a horizontally scrollable navigation band and panels stack. Native form controls, focus outlines, labels, a skip link, status/error roles, dialog focus return and relative-picker keyboard controls exist in source. That is evidence of implementation, not assistive-technology or WCAG certification.

Sources: `src/client/Overview.tsx` (`Bars`, `Overview`); `src/server/registry.ts` (`insights`); `src/client/styles.css`; `src/client/consent.css`; `src/client/ui.tsx` (`Avatar`, `Modal`).

The following are actual headless Chromium captures produced during this delivery and visually inspected for this handoff. Their test databases contain only invented baseline/added fixture people; they do not show the user's current local database. The desktop viewport was 1440×1000 and the mobile viewport 390×844; some images are full-page captures with greater pixel height. Captures establish those rendered states and visible messages. The associated source and automated journeys establish interaction/state behaviour; screenshots alone do not establish every transition, responsiveness at every size, or human acceptance.

![Requests with one partially decided bundle](screenshots/requests-desktop.png)

*1440×1000; Henry reviewing Esther's synthetic bundled request. Email is approved, phone remains pending, and one actionable item is displayed. This is a rendered fixture after a partial decision, not the untouched seed inbox. Source owners: `Requests`, `Registry.inbox` and `decideRequest`.*

![Inline person editing with retained invalid input](screenshots/desktop-profile.png)

*1440×2345 full page; Henry's inline editor retains an attempted birth-year change to 2020 while the saved details still show 1979. The server rejects making a person with spouse links a minor; the message is visible next to the retained input. The lower family explorer remains present. Source owners: `InlinePersonEditor`, `MutationForm`, `Registry.updatePerson`.*

![Mobile profile and protected sibling](screenshots/mobile-profile.png)

*390×2239 full page; Henry's profile/family explorer with test-added adult and protected-minor siblings sharing a recorded parent. Cards stack and the minor appears anonymously with a stable record ID. These siblings are fixture additions for the journey, not seed facts. Source owners: `FamilyExplorer`, `Registry.family`, `project`.*

![Exact proactive sharing preview](screenshots/share-review.png)

*1440×1649 full page; the modal reviews Henry `p001`, Ruth `a-basic`, and Phone before granting. The capture shows review, not proof that the button has completed its save; the accompanying browser journey checks the resulting named grant. The modal backdrop covers the viewport while the full-page capture also includes content below it. Source owner: `ShareEditor`.*

![Approved business association with person-owned visibility](screenshots/business-association.png)

*1440×1831 full page; Grace's test-created, approved association displays agreed role Carpenter and Named role visibility, with role-change/end actions. The visible success notice follows changing disclosure. This association was added by the isolated consent journey. Source owners: `Associations`, `ConsentWorkflow.associations` and `changeAssociation`.*

![Escalated family correction with preserved explanations](screenshots/family-correction.png)

*1440×1013; isolated synthetic administrator view after refusal and explicit escalation. The targeted parent relationship, direction, status and optional dates are visible, together with the original reason and labelled refusal/escalation notes. Both resolution actions are available. This final capture was refreshed and inspected after the two Spec findings were corrected; it is a particular rendered state, not human usability acceptance.*

## Architecture, storage and local operation

The browser renders a React application and sends JSON requests under `/api`, including an `x-actor-id` header. Fastify validates the actor and delegates registry/consent operations. `Registry` owns people, permissions, searches, professional/business records, access grants and actor-specific projections; `ConsentWorkflow` owns proposal/association transitions and updates. Shared TypeScript contracts describe the returned projections. Raw personal data remains in SQLite and passes through backend projection before ordinary API output. There is no external service, AI model, background job queue or independent sync agent in the implemented runtime.

| Owner | Consequential responsibility |
| --- | --- |
| `src/server/app.ts` / `createApp` | HTTP routes; 64 KiB body limit; errors as JSON; no-store API responses; local same-origin mutation checks when an Origin header is supplied; built static interface when `dist/index.html` exists |
| `src/server/registry.ts` / `Registry` | Shared record authority, validation, disclosure, field requests/grants, discovery and insights |
| `src/server/consent.ts` / `ConsentWorkflow` | Current-controller proposals, canonical approval application, business visibility and in-app updates |
| `src/server/database.ts` | Database open/close, transaction boundary, SQL migrations, fresh seeding and complete reset |
| `migrations/001-initial.sql`, `002-consent-workflows.sql` | Explicit schema, baseline tables and schema 2 grants/bundles/proposals/associations/updates |
| `src/client/App.tsx`, `api.ts` | Acting identity, section/draft state and mutation-triggered resource refresh |

All protected API routes require a valid existing actor; health and initial bootstrap are exceptions, with bootstrap defaulting to Henry. This is actor simulation, not authentication: an operator can select the administrator, and a client can supply a valid actor ID. Local Origin checks do not create identity verification or authorization of a real human. The default server binds to `127.0.0.1:3001`; the repository supports overriding host/port, but the delivered operating model is one local computer.

Setup is `npm ci`, `npx playwright install chromium`, `npm run build`, then `npm start`. The server serves both built UI and API at the local address. `npm run dev` starts Vite on 5173 and Fastify on 3001 without opening a browser. Vite proxies `/api` while retaining the browser Host needed by the local Origin check. Interface changes need a fresh build for `npm start`; backend changes need a restart. The runtime does not restart the user's existing server automatically.

The default database is `data/acholiweb.sqlite`, overridable by `DB_PATH`. Opening applies SQL migrations transactionally and seeds only a fresh migrated file without baseline metadata or people. Existing baseline-marked files keep edits. Existing people without recognized baseline metadata and schemas newer than supported are rejected rather than overwritten. Migration 2 adds bundles, grants and consent workflows and converts existing approved requests to explicit grants; it does not reseed people/accounts. Reset also runs as a single transaction.

File-backed storage uses foreign keys, WAL journaling, FULL synchronization and exclusive access established before the first read. A second backend or database-tool connection cannot share the file; network-share paths are rejected. The existing ADR records this single-connection policy and an earlier local write-latency investigation. Those historical timings are not a performance guarantee. Stop the owning backend before external database inspection/copying. The Node SQLite API remains experimental and synchronous; SQL work runs on the server event loop, and directory/family queries load bounded prototype arrays rather than providing a scalable remote-query architecture.

Owners: `src/server/main.ts`; `src/server/database.ts:23` (`openDatabase`), `transaction`, `resetDatabase`; `migrations/002-consent-workflows.sql`; `scripts/dev.mjs`; `vite.config.ts`; ADR 0004. Persistence/migration/reset have public-HTTP and lifecycle test coverage; no destructive operation was performed on the user's file for this assessment.

## Development tools and verification basis

The repository provides focused `typecheck`, `test`, `build` and `test:e2e` scripts. `check` runs them sequentially. HTTP tests use isolated SQLite files. Playwright uses Chromium headless, one worker, zero retries and a separate disposable backend/database on port 4173; it refuses an already running server rather than silently reusing one. Failure screenshots/traces and JSON results are configured. This report did not rerun suites or create another server.

`npm run verify -- <script> -- <arguments>` wraps only the supported verification scripts, forwarding arguments and preserving the child exit result. Each run writes a unique ignored `.scratch/verification` directory with complete output and a JSON summary of command, timestamps, duration and status. A running/interrupted summary is not a pass. The wrapper prints evidence paths and a bounded failure excerpt; it does not redact output. These local logs are development evidence, not proof that a later edited/staged tree is identical to the tested state. The workflow also defines an ignored recovery checkpoint; no automatic commit gate, hook or CI system was added.

`npm run check:runtime` reads local `/api/health` with a three-second timeout and compares its version with `package.json`. It does not start, stop or modify a process/database. A matching response establishes only version agreement, not source commit or built-asset identity. The delivery owner's final read-only comparison found the existing server at port 3001 still reporting **0.2.0**, against delivered **0.3.0**. The server and user database were left unchanged. That running instance requires a stop/restart of the delivered backend (and an up-to-date interface build) before its behaviour can represent this snapshot.

### Current delivery evidence

| Evidence class | State at report drafting |
| --- | --- |
| Fresh source assessment | All significant application systems above traced to implementation owners; documentation claims were not treated as proof of delivery |
| Full verification attempt | The delivery owner reported a 118.4-second full attempt: typecheck, all 41 then-existing integration/tool tests and build passed; **25 of 26** browser journeys passed. An older expected button label caused the remaining browser timeout. This command did **not** finish with a zero exit code. |
| Focused correction and post-review checks | Correcting that legacy fixture expectation produced a passing focused family journey (13.8 seconds). Two Spec review findings were then fixed: retain refusal/escalation explanations and show exact sanitized relationship details. Post-review checks passed nine HTTP cases (5.525 seconds), typecheck (4.127 seconds), build (5.698 seconds) and two affected family browser journeys (17.464 seconds). Across full/focused runs, **42 distinct integration/tool cases and all 26 distinct browser journeys have passing evidence**. This union is not a single all-green full-command result. |
| New journey coverage | Existing test definitions cover inline Save/Cancel and failed-save retention/guards; protected siblings; proactive exact-preview sharing; partial bundle decisions/count; own-person-only blanket revoke; hidden/default business association and free withdrawal; declined correction through explicit escalation/resolution |
| Render inspection | The six selected screenshots above were inspected and are readable/nonblank. Desktop and narrow mobile evidence exists; there was no visible browser launch for this assessment |
| Review clearance / commit | Delivery owner reported Standards review with zero findings and two P2 Spec findings resolved/rechecked, leaving zero remaining findings. Feature and final HEAD commits are recorded above. This is review clearance, not human product acceptance. |
| User acceptance | Human usability, aesthetic acceptance, cultural review and assistive-technology testing remain pending |

Public test owners: `tests/api.test.ts`, `relatives.test.ts`, `consent-http.test.ts`, `database-lifecycle.test.ts`; browser owners under `tests/e2e/`, especially `consent-profile.spec.ts` and `consent-workflows.spec.ts`; tooling owners `scripts/verify.mjs`, `check-runtime.mjs`, `playwright.config.ts`. The final affected browser wrapper evidence is `.scratch/verification/2026-11-16T02-08-21.887Z-d3611bfc-b697-47a6-8de4-bf30cdce0748/summary.json`; the delivery record is `docs/verification/consent-delivery.md`. These are traceability pointers; the outcomes and limits are fully stated here. The earlier 0.2.0/0.1.0 records describe prior passing checks; they do not verify new 0.3.0 transitions. Full bulk logs and private databases are intentionally outside this portable handoff.

Focused human review remains unperformed: whether people can distinguish ending a spouse link from correcting it; understand multi-field partial decisions and own-versus-stewarded revocation scope; distinguish hidden association, Associate and role disclosure; identify repeated-name relatives correctly; and recognise that demo switching/account linking are simulations. Expected current behaviour for those tasks is described in the preceding sections. No claim of measured time savings, task success rate, visual approval or cultural representativeness follows from automated coverage.

## Confirmed limits and development status

| Classification | Current condition |
| --- | --- |
| Deliberate local prototype boundary | Invented data only; password-free actor switching/account claim; subscription flag without payments; one local backend/database; no verified real identity or production deployment |
| Confirmed technical constraints | Experimental synchronous SQLite; exclusive single-file connection; no cross-tab real-time updates; full matching arrays with client display limits; coarse year-only age decisions; fixed seed birth years age over calendar time |
| Confirmed history/presentation limits | Requests may reuse mutable rows on resubmission; no per-action undo, version history, timestamps/event ledger or global administrator proposal history. Workflow History means retained involved state, not an audited consent archive. Completed access rows can remain under incoming All statuses while completed proposals move to History |
| Confirmed disclosure boundary | Hidden people retain stable IDs and anonymous relationship positions; identity, email and phone are independent. There is no public sharing or inference that a family/business connection authorises contacts |
| Implemented, acceptance unverified | Inline editing, shared family exploration, controller proposals/escalation, named grants/revocation, association agreement and person-owned visibility are present in source and representative tests; human acceptance remains separate |
| Not implemented in this delivery | External mail/SMS, automatic expiry, real authentication/identity claims, payment processing, duplicate-person merging, hosted operation, shared business editing, date calendars, qualification/CV verification, BOQ/project libraries, AI/voice and staff HR |
| Agreed future note, no delivered infrastructure | Onboarding review of retained grants/pending decisions when a member takes control. The current transfer/retention policy exists, but its future onboarding interface does not |
| Exploratory, not delivery commitments | Richer relative-discovery/profile cards, wider association eligibility, anonymous staffing counts and broader/public visibility remain recorded possibilities. No supporting feature is implied by those notes |

Historical design/verification records describe the original schema and administrator-only family rules. The implementation inspected here uses schema 2 and controller proposals under ADR 0005; `docs/seed-baseline.md` now also distinguishes schema 2 from baseline version 1.0.0. Earlier approved records remain useful chronology, but do not override the delivered follow-up. The unchanged running 0.2.0 server remains an explicit handover gap.

## What You Need to Know Before Designing AcholiWeb Further

AcholiWeb currently lets a local reviewer maintain shared invented people, create/switch member accounts, explore recorded families and siblings, browse/edit entitled skills and businesses, request or proactively share named information, revoke precisely scoped grants, and agree or withdraw family/business connections. All of these use the same persisted SQLite records. The starting community has 500 people, 101 accounts and 68 businesses; it is a fictional coverage fixture, not a demographic model.

Control and disclosure are central to the existing design. Account holders control themselves, stewards control accountless records, administrators can correct records, and pending proposal decisions follow current controllers. Explicit grants survive a control transfer. Email, phone and protected identity remain independent permissions. A pending relationship proposal is not a family fact; a pending role is not a changed job role. Either spouse controller may record an ending, and either business party may withdraw, while deleting an incorrect cross-controller family link uses agreement or explicit escalation after refusal. The Requests count represents actionable bundles/proposals, not messages or individual fields.

The evidenced strengths are connected persistence, server-enforced actor projections, explicit shared identities, atomic relative creation and scoped revocation, and representative automated coverage of privacy/consent transitions. The main practical limits are demo identity and subscription simulation, conservative birth-year ages, limited record matching, local mutable history, inconsistent completed-access/proposal placement, a bounded two-step family view, no real-time updates and one synchronous exclusive SQLite connection. Existing screenshots demonstrate particular synthetic desktop/mobile states; usability, aesthetics, assistive technology and cultural acceptance remain unverified. The committed delivery has passing evidence for 42 distinct integration/tool cases and all 26 browser journeys across full and focused runs, with zero remaining review findings; the initial full command failed on an outdated browser expectation, so it is not represented as one clean full-suite command. The user's server still reports 0.2.0 and requires restart to load 0.3.0.

Future design discussions must not assume real authentication, global audit history, production consent infrastructure, public sharing, verified demographics, broader association eligibility or onboarding review already exist. The accepted future onboarding note and exploratory discovery/visibility ideas are separate from delivered behaviour. The historical HTML/SRS and original prototype brief remain context; the implemented shared-record model and approved 0.3.0 consent decisions describe this snapshot.

## Bundled evidence

- [verification.json](<evidence/verification.json>)
