# GoAcholi256

A locally runnable community-registry prototype for stakeholder feedback. People, businesses and contacts in the training registries are synthetic. Application version **0.11.0**, Scenario baseline **1.0.0**, Population baseline **1.1.0**, Extended family baseline **1.0.0**, SQLite schema **2**.

## Requirements and setup

Use Node **24.14 or later in the 24.x line**, with npm. Node's built-in SQLite driver is experimental; its startup warning is expected. No database server, cloud account, API key or paid runtime service is required. Initial dependency/browser downloads require internet access; normal operation does not.

```powershell
npm ci
npx playwright install chromium
npm run build
npm start
```

Open **http://127.0.0.1:3001** in your browser. `npm start` serves both the built interface and backend from this address. Build again after interface changes, and stop/restart `npm start` after backend changes to load new routes and behaviour. For development, `npm run dev` runs Vite at **http://127.0.0.1:5173** and the backend at port **3001**; stop both with Ctrl+C. The launcher does not open a browser window.

The app stores three independent registries under `data/registries/`: `scenario.sqlite`, `population.sqlite` and `extended-family.sqlite`. A fresh setup starts with Scenario demo. Each additional registry is created when first selected. The server-wide choice is saved in `selection.json`. Ordinary restarts preserve edits and the chosen registry. `REGISTRY_DATA_DIR` selects another local directory. The legacy `data/acholiweb.sqlite` (or previously configured `DB_PATH`) remains outside the registry selector. [Extended family Population trial](docs/extended-family-trial.md).

Only one backend can own these files at a time. Stop it before opening a registry in another database tool or making a file backup. File-backed storage uses exclusive WAL with full synchronization; network shares are unsupported. `PORT` can select another backend port; the Vite development proxy expects port 3001. The default listener is loopback. Keep the prototype on the local computer.

## Trying the prototype

Overview combines the selected registry’s counts, tools and insights with **Discover Acholiland**, which links to the history and timeline, cultural traditions and the office-holder directory from the v5.0 reference. Use the appearance control in the Training banner to choose light or dark mode. The footer’s **About this demo** page explains synthetic data and sharing.

Choose **Help** in the Training banner to open the matching section of the user guide. In the navigation rail, **What’s New** shows recent releases, **Credits** opens the **Our team** and **Sources** sections, and **Send feedback** opens a practice dialog and shows its delivery status.

Add the user-facing summary, release date and version to [in-app release notes](src/client/release-notes.ts) when delivering a new release. Keep the newest entry first.

Population baseline 1.1.0 gives all 5,000 seeded people distinct full names and
spreads its generated background across Uganda plus 59 overseas cities in 42
countries (80% of background residences overseas). Home areas and birthplaces
remain predominantly Uganda-based for a fictional diaspora demonstration. The
20 core scenario people and all relationships remain unchanged. Existing files
adopt the new seed only after an explicit Population reset, which discards that
registry's experiments; rebuilding/restarting alone preserves them.

Use **Registry** beside the identity controls to select **Scenario demo** (20 people, 5 accounts, 10 businesses) or **Population demo** (5,000 people, 1,001 accounts, 1,009 businesses). These are baseline counts, not demographic claims. Both have the same core examples and independent edits, permissions and resets. Registry selection is shared by connected tabs/browsers and survives server restarts; demo identity remains tab-local, falling back to Henry if absent in the destination.

Switching silently discards unsaved drafts, closes editors and returns tabs to Overview. Submitted saves/resets finish in the original registry before switching commits. An unavailable destination leaves the current registry selected and displays an error. **Scenario guide** is a read-only guide to identities, starting states, actions and expected results; its examples assume the reset baseline. See [the scenario coverage guide](docs/scenario-guide.md).

The **Demo identity** control switches the acting member. Curated accounts demonstrate multiple spouses, stewardship, a Basic member with saved records, a requester and an administrator. Switching identities simulates account permissions; it does not authenticate the operator.

An account holder controls their own person record. **Basic** and **Subscriber** are membership tiers. Stewardship and business management are responsibilities an account can hold alongside either tier. The local prototype assigns one steward per accountless person record and one manager per business, and models administrator privileges as a permission on a member account. [Domain glossary](GLOSSARY.md) · [Hosted registry permissions and audit decision](docs/adr/0007-hosted-registry-permissions-and-audit.md)

**My profile**, below Overview, opens the acting member's existing personal/contact details and family explorer. It stays open for the new member when switching demo identities there; Visualisations retains its selected sub-tab and reloads permitted data on identity changes. Identity switching elsewhere returns to Overview. Following a relative opens People & families, and My profile takes you back to your own record.

- Explore shared people and families; create a person, edit an authorized record, or add explicit parent/spouse links. A person can exist without an account. Missing relatives remain unrecorded rather than becoming fabricated people.
- In **Add relationship**, choose a parent, child or spouse. Type in **Find a relative** and select the intended record (Arrow keys and Enter also work), or use **Add a new relative** at the top to fill the full person form in the popup. The new person and link save together; cancelling creates nothing. Parent/child links have no status/date controls; spouse dates depend on Current/Past status. Creating a relative does not create an account.
- Existing profile details edit inline with **Save changes** and **Cancel editing**. Failed saves keep your input, and leaving a changed form asks before discarding it. Siblings have a dedicated group based on recorded shared parents; full/half sibling status is not inferred.
- **Requests** collects access bundles, family/business proposals, shared access and updates. Its sidebar number counts actionable bundles/proposals, not individual fields or read/unread messages. Select several restricted fields for one person and submit one reason; recipients still decide each field separately. Group by person or information type and filter status/type.
- **Share information** proactively grants selected fields to a named account after an exact preview. Shared access supports individual/group revocation and a separate per-stewarded-person revoke-all. **Revoke all access to my information** affects only your own person. Explicit grants persist when a person gains an account or changes steward; current controllers handle pending decisions and former stewards lose automatic control access.
- Cross-controller family additions await the other controller. Pending proposals do not appear as links. Either controller can **Mark as past spouse** immediately. **Correct connection** proposes deleting an incorrect link; a refusal may explicitly go to the administrator, and the existing connection stays until agreement/resolution.
- Adult member accounts can associate with businesses by mutual proposal/confirmation, with an optional agreed job role. Later role changes need agreement. Associations start Hidden; the person can reveal their name as Associate or with the agreed role. Proposing/confirming, role changes and revealing more require a subscription. Reading, declining/cancelling, hiding/reducing visibility and ending remain free. Either side can end an association; it leaves ordinary listings and stays in involved history.
- Create an account by linking an accountless person or creating a minimal new person. The new account takes control of that record. This is an intentional demo shortcut, without identity verification or a claim-approval workflow. [Proposed record-claim flow](docs/Roadmap.md#record-control-and-discovery)
- Request individual restricted fields. Switch to the account holder or steward to approve/deny; approved grants can be revoked. Minor identities use placeholders unless visible to that account. Birth-year-only ages are treated conservatively.
- Browse professional skills and businesses as any member. Toggle the simulated subscription to create/edit authorized professional or business records. Turning it off preserves read access to saved owned records.
- Compare current residence and home areas, explore skill/business breakdowns and recenter the family explorer on another person. These views derive from persisted, actor-visible records.

To restore the active registry's versioned starting state, switch to **Alex Okello — administrator**, open **Demo administration**, choose **Reset demo** and complete the confirmation naming that registry. Its complete baseline is restored; the other registry is unchanged. New accounts and experimental edits in the reset target disappear. Reset is explicit, never part of ordinary startup.

## Visualisations

Open **Visualisations** from the sidebar. Start on the Diaspora globe. Choose Galaxy or More views in the top bar. Find a person opens a record. Filters narrows the scene by search, place or skill. Select a mark, a group or a person to inspect its records. **Open profile** takes you to the existing profile and **Back to Visualisations** reloads the permitted data while restoring exploration. Refresh explicitly after changes made elsewhere. A registry switch clears the exploration.

Comparisons, World map and Family explorer fit narrow screens. The other six views use a desktop layout. Diaspora globe and Community galaxy use local WebGL rendering. World map and Community network provide alternatives if WebGL is unavailable. See [view meanings and limits](docs/visualisations.md) and [geography sources](docs/offline-geography.md).

## Checks

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm run check` typechecks once, runs HTTP/tooling tests, builds the client and runs browser journeys. Standalone `npm run build` also typechecks. Both test runners use at most two workers by default. HTTP tests use isolated file-backed SQLite databases, normally the compact Scenario seed; legacy/migration and Population cases retain dedicated coverage. Playwright runs Chromium **headless**. Each worker owns a server on a dynamically assigned loopback port and independent disposable registries; tests retain resets and scoped request headers. It never uses the user's databases. No visible window or HTML-report popup is launched. Each Playwright run builds a private client bundle shared by its workers. A concurrent production build or second browser run can proceed independently. Worker teardown shuts down its own server and validates cleanup; interrupted runs may leave ignored `.scratch/browser-*` directories.

See the [seven-view Population trial](docs/seven-view-trial.md), [globe and galaxy Population trial](docs/globe-galaxy-trial.md), [0.5.0 verification and review](docs/verification/visualisations.md) and `docs/verification/completion.md` for the original prototype. Automated checks and screenshots do not establish human usability, aesthetic acceptance, cultural representativeness or production security certification.
The 0.4.0 delivery record is `docs/verification/registry-delivery.md`; earlier
consent verification remains in `docs/verification/consent-delivery.md`. Restart
the backend after upgrading. The application does not restart it automatically,
and the old single-registry file is not imported into the new profiles.

For compact verification output with complete saved logs:

```powershell
npm run verify -- test -- tests/verification-tools.test.ts
npm run verify -- test:e2e -- tests/e2e/relationships.spec.ts
npm run verify -- typecheck
npm run verify
```

The final command wraps the existing complete `check`; focused browser checks
still need an up-to-date build. Each run prints paths to its ignored
`.scratch/verification/<run>/output.log` and `summary.json`. The summary records
command, status, exit code, timestamps and duration, plus each complete-check
phase's status, exit code and duration. Failure stops later phases and marks them
skipped. Browser reports, screenshots, traces and measurements have unique paths
under `.scratch/browser-results/<run>/`, with separate test output directories.
Failures keep their nonzero
exit code and print a bounded excerpt. Full logs may contain anything emitted by
the check, so keep secrets out of arguments and fixture output.

Before handover, use `npm run check:runtime` (default
`http://127.0.0.1:3001`) or `npm run check:runtime -- http://127.0.0.1:5173`.
It reads `/api/health`, compares with package.json and fails for mismatched,
unreachable or invalid responses. It never starts/stops a server or changes data.
Matching versions do not prove identical source or built assets.
See [the development workflow](docs/development-workflow.md) for the implementation
loop, ignored recovery checkpoint and local commit gate.

Install the repository-local gate with `npm run setup:hooks`. It configures only
this checkout's `.githooks` path and refuses to replace a different configured
path. Before a commit it checks staged whitespace and typechecks the working
tree. It does not run the full suite or establish that the exact staged content
passed tests. Complete verification and review remain explicit finishing steps.
The gate validates a commit; the agent's implement skill/workflow instructs it
to make the commit. No Git hook creates commits automatically.

For a reproducible isolated Population observation, use
`npm run measure:registries` (project drive) or
`npm run measure:registries -- --storage temp` (OS temporary drive). Each command
creates fresh files, measures public HTTP queries and warm reopening, verifies
5,000 people, then removes its temporary databases. A unique JSON report under
`.scratch/measurements/` records conditions, counts, timings and response sizes.
Browser render latency is separate; OS caches are uncontrolled. Measurements are
diagnostic observations rather than timing assertions in the routine suite.

## Design and limits

React/Vite renders the interface; Fastify owns every mutation, permission decision and sanitized response. A registry module contains shared-record behavior and SQLite queries. SQL files in `migrations/` are applied transactionally; databases with newer schemas are rejected. The synthetic generator is deterministic and independent of display names. See `docs/seed-baseline.md`, `GLOSSARY.md` and `docs/adr/`.

The authoritative design is [Design Handoff — AcholiWeb Local Prototype](<docs/design/Design Handoff - AcholiWeb Local Prototype.md>). The supplied HTML and SRS are references. `docs/reference-departures.md` records the reduced field set and shortcuts. Hosting, real personal data, production authentication, live payments, files/BOQ libraries, AI/voice, staff HR, shared business editing, availability calendars, grant expiry and history are outside this milestone.
