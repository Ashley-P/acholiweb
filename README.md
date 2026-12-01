# GoAcholi256

A locally runnable community-registry prototype for stakeholder feedback. People, businesses and contacts in the training registries are synthetic. Application **0.12.1**. Visitor baselines are **1.1.0** for Scenario, **1.2.0** for Population and **1.1.0** for Extended family. Registry schema **2** and the original operator baselines are independent of this release.

## Requirements and setup

Use Node **24.14 or later in the 24.x line**, with npm. Node's built-in SQLite driver is experimental; its startup warning is expected. No database server, cloud account, API key or paid runtime service is required. Initial dependency/browser downloads require internet access; normal operation does not.

```powershell
npm ci
npx playwright install chromium
npm run build
npm start
```

Open **http://127.0.0.1:3001** in your browser. `npm start` serves both the built interface and backend from this address. Build again after interface changes, and stop/restart `npm start` after backend changes to load new routes and behaviour. For development, `npm run dev` runs Vite at **http://127.0.0.1:5173** and the backend at port **3001**; stop both with Ctrl+C. The launcher does not open a browser window.

The public demo is the default. Each browser starts as Henry Otim in its own Scenario. Selecting Population or Extended family creates that dataset for the visitor on first use. A browser cookie identifies the visitor across tabs and restarts. Visitor progress lives under `REGISTRY_DATA_DIR/visitor-demo-v1/` (default parent `data/registries`). Seven days without activity expires all three private datasets. Idle discovery polls do not extend the deadline.

For the original internal review experience, explicitly set `ACHOLIWEB_MODE=operator` when starting a separate local server. Its saved files are `scenario.sqlite`, `population.sqlite`, `extended-family.sqlite` and `selection.json` in the parent directory. Public copies are seeded from code. The legacy `data/acholiweb.sqlite` and saved operator files remain outside visitor reset and cleanup.

Only one backend can own these files at a time. Stop it before opening a registry in another database tool or making a file backup. File-backed storage uses exclusive WAL with full synchronization; network shares are unsupported. `PORT` can select another backend port; the Vite development proxy expects port 3001. The default listener is loopback. Keep the prototype on the local computer.

## Trying the prototype

Overview combines the selected registry’s counts, people and family links with **Discover Acholiland**, which links to the history and timeline, cultural traditions and the office-holder directory from the v5.0 reference. Use the appearance control in the Training banner to choose light or dark mode. The footer’s **About this demo** page explains synthetic data and sharing.

The demonstration notice appears across the app, including editorial pages and Visualisations. Choose **Help** in the Training banner to open the matching section of the user guide. In the navigation rail, **What’s New** shows recent releases, **Credits** opens the **Our team** and **Sources** sections, and **Send feedback** opens the email feedback dialog. Set `DEMO_FEEDBACK_ADDRESS` to the owner’s inbox and restart to enable addressed email drafts. The unset state explains that the address is pending.

Add the user-facing summary, release date and version to [in-app release notes](src/client/release-notes.ts) when delivering a new release. Keep the newest entry first.

Start the welcome tour, choose **Find yourself** in Community Network, then select a relative to see the recorded path from Henry in Family Explorer. **Replay tour** is in the sidebar or phone menu. **Registry** selects Scenario (20 people), Population (5,000) or Extended family (5,000). Switching returns this browser’s tabs to Overview. Submitted writes finish in the dataset where they started.

Henry starts as a subscriber. In **Requests**, he can decide Esther’s incoming request for his email. He can separately send a request to another person from their profile. Other controllers retain authority over their own records. In the public demo, **Create account** creates an invented member in the active private dataset and switches to it. You can also link an account to an eligible person you steward. Use **Demo identity** to switch between Henry and the accounts created in that dataset. Switching or resetting datasets starts again as Henry. The operator identity chooser, scenario guide and administrator tools are available in internal operator mode.

An account holder controls their own person record. **Basic** and **Subscriber** are membership tiers. Stewardship and business management are responsibilities an account can hold alongside either tier. The local prototype assigns one steward per accountless person record and one manager per business, and models administrator privileges as a permission on a member account. [Domain glossary](GLOSSARY.md) · [Hosted registry permissions and audit decision](docs/adr/0007-hosted-registry-permissions-and-audit.md)

**My profile** opens the acting member’s record. Following a relative opens People & families. The profile and Family Explorer detail panel explain the selected person’s connection to Henry in the visitor demo.

- Explore shared people and families; create a person, edit an authorized record, or add explicit parent/spouse links. A person can exist without an account. Missing relatives remain unrecorded rather than becoming fabricated people.
- In **Add relationship**, choose a parent, child or spouse. Type in **Find a relative** and select the intended record (Arrow keys and Enter also work), or use **Add a new relative** at the top to fill the full person form in the popup. The new person and link save together; cancelling creates nothing. Parent/child links have no status/date controls; spouse dates depend on Current/Past status. Creating a relative does not create an account.
- Existing profile details edit inline with **Save changes** and **Cancel editing**. Failed saves keep your input, and leaving a changed form asks before discarding it. Siblings have a dedicated group based on recorded shared parents; full/half sibling status is not inferred.
- **Requests** collects access bundles, family/business proposals, shared access and updates. Its sidebar number counts actionable bundles/proposals, not individual fields or read/unread messages. Select several restricted fields for one person and submit one reason; recipients still decide each field separately. Group by person or information type and filter status/type.
- **Share information** proactively grants selected fields to a named account after an exact preview. Shared access supports individual/group revocation and a separate per-stewarded-person revoke-all. **Revoke all access to my information** affects only your own person. Explicit grants persist when a person gains an account or changes steward; current controllers handle pending decisions and former stewards lose automatic control access.
- Cross-controller family additions await the other controller. Pending proposals do not appear as links. Either controller can **Mark as past spouse** immediately. **Correct connection** proposes deleting an incorrect link; a refusal may explicitly go to the administrator, and the existing connection stays until agreement/resolution.
- Adult member accounts can associate with businesses by mutual proposal/confirmation, with an optional agreed job role. Later role changes need agreement. Associations start Hidden; the person can reveal their name as Associate or with the agreed role. Proposing/confirming, role changes and revealing more require a subscription. Reading, declining/cancelling, hiding/reducing visibility and ending remain free. Either side can end an association; it leaves ordinary listings and stays in involved history.
- In operator mode, create an account by linking an accountless person or creating a minimal new person. The new account takes control of that record. This is an intentional demo shortcut, without identity verification or a claim-approval workflow. [Proposed record-claim flow](docs/Roadmap.md#record-control-and-discovery)
- Request individual restricted fields. The account holder or steward decides requests; approved grants can be revoked. Minor identities use placeholders unless visible to that account. Birth-year-only ages are treated conservatively.
- Browse professional skills and businesses as any member. Toggle the simulated subscription to create/edit authorized professional or business records. Turning it off preserves read access to saved owned records.
- Compare current residence and home areas, explore skill/business breakdowns and recenter the family explorer on another person. These views derive from persisted, actor-visible records.

Use **Start over**, check the dataset named in the dialog and type **RESET** to restore your current private dataset. Other datasets and visitors keep their progress. In operator mode, the administrator can restore the selected operator dataset through **Demo administration**.

## Visualisations

The visitor workspace opens Community Network on both phone and desktop. Find yourself selects Henry. Follow a relative into Family Explorer, inspect a branch or open the person’s profile. Use **Back to Visualisations** to return to the current exploration. Phones have a view selector and touch controls. The detailed mobile layouts target Community Network and Family Explorer. The 3D globe and galaxy depend on WebGL. [View meanings and limits](docs/visualisations.md) · [Geography sources](docs/offline-geography.md)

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

The final command wraps the existing complete `check`. Use focused checks for
scoped changes and the complete check for releases or changes spanning multiple
workflows. Each run prints paths to its ignored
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
passed tests. Review the diff and choose verification that matches the change.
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
