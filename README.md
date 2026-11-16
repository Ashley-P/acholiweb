# AcholiWeb

A locally runnable community-registry prototype for stakeholder feedback. All people, businesses and contacts are synthetic. Application version **0.3.0**, baseline **1.0.0**, SQLite schema **2**.

## Requirements and setup

Use Node **24.14 or later in the 24.x line**, with npm. Node's built-in SQLite driver is experimental; its startup warning is expected. No database server, cloud account, API key or paid runtime service is required. Initial dependency/browser downloads require internet access; normal operation does not.

```powershell
npm ci
npx playwright install chromium
npm run build
npm start
```

Open **http://127.0.0.1:3001** in your browser. `npm start` serves both the built interface and backend from this address. Build again after interface changes, and stop/restart `npm start` after backend changes to load new routes and behaviour. For development, `npm run dev` runs Vite at **http://127.0.0.1:5173** and the backend at port **3001**; stop both with Ctrl+C. The launcher does not open a browser window.

The database is created on first startup at `data/acholiweb.sqlite`. Ordinary restarts preserve edits. Only one backend can open a given database: stop it before opening that file in another tool or making a file backup. File-backed storage uses exclusive WAL with full synchronization; network shares are unsupported. `DB_PATH` can select another local database and `PORT` another backend port; the Vite development proxy expects port 3001. The default listener is loopback. Keep the prototype on the local computer.

## Trying the prototype

The **Demo identity** control switches the acting member. Curated accounts demonstrate multiple spouses, stewardship, a non-subscriber with saved records, a requester and an administrator. Switching identities simulates account permissions; it does not authenticate the operator.

**My profile**, below Overview, opens the acting member's existing personal/contact details and family explorer. It stays open for the new member when switching demo identities there; identity switching elsewhere returns to Overview. Following a relative opens People & families, and My profile takes you back to your own record.

- Explore shared people and families; create a person, edit an authorized record, or add explicit parent/spouse links. A person can exist without an account. Missing relatives remain unrecorded rather than becoming fabricated people.
- In **Add relationship**, choose a parent, child or spouse. Type in **Find a relative** and select the intended record (Arrow keys and Enter also work), or use **Add a new relative** at the top to fill the full person form in the popup. The new person and link save together; cancelling creates nothing. Parent/child links have no status/date controls; spouse dates depend on Current/Past status. Creating a relative does not create an account.
- Existing profile details edit inline with **Save changes** and **Cancel editing**. Failed saves keep your input, and leaving a changed form asks before discarding it. Siblings have a dedicated group based on recorded shared parents; full/half sibling status is not inferred.
- **Requests** collects access bundles, family/business proposals, shared access and updates. Its sidebar number counts actionable bundles/proposals, not individual fields or read/unread messages. Select several restricted fields for one person and submit one reason; recipients still decide each field separately. Group by person or information type and filter status/type.
- **Share information** proactively grants selected fields to a named account after an exact preview. Shared access supports individual/group revocation and a separate per-stewarded-person revoke-all. **Revoke all access to my information** affects only your own person. Explicit grants persist when a person gains an account or changes steward; current controllers handle pending decisions and former stewards lose automatic control access.
- Cross-controller family additions await the other controller. Pending proposals do not appear as links. Either controller can **Mark as past spouse** immediately. **Correct connection** proposes deleting an incorrect link; a refusal may explicitly go to the administrator, and the existing connection stays until agreement/resolution.
- Adult member accounts can associate with businesses by mutual proposal/confirmation, with an optional agreed job role. Later role changes need agreement. Associations start Hidden; the person can reveal their name as Associate or with the agreed role. Proposing/confirming, role changes and revealing more require a subscription. Reading, declining/cancelling, hiding/reducing visibility and ending remain free. Either side can end an association; it leaves ordinary listings and stays in involved history.
- Create an account by linking an accountless person or creating a minimal new person. The new account takes control of that record. This is an intentional demo shortcut, without identity verification or a claim-approval workflow.
- Request individual restricted fields. Switch to the account holder or steward to approve/deny; approved grants can be revoked. Minor identities use placeholders unless visible to that account. Birth-year-only ages are treated conservatively.
- Browse professional skills and businesses as any member. Toggle the simulated subscription to create/edit authorized professional or business records. Turning it off preserves read access to saved owned records.
- Compare current residence and home areas, explore skill/business breakdowns and recenter the family explorer on another person. These views derive from persisted, actor-visible records.

To restore the versioned starting state, switch to **Alex Okello — administrator**, open **Demo administration**, choose **Reset demo** and complete the confirmation. This restores all 500 people, accounts, stewardship, relationships, professional/business records, requests and grants. New accounts and experimental edits disappear. Reset is an explicit action, never part of ordinary startup.

## Checks

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`npm run check` runs those checks in order. Vitest tests use isolated file-backed SQLite databases. Playwright runs Chromium **headless**, with a separate disposable database on port4173, and never uses `data/acholiweb.sqlite`. It refuses to reuse an existing server on that port. No visible window or HTML-report popup is launched. Run the build before browser checks. The suite removes normal test databases; interrupted runs may leave ignored `.scratch/browser-*` directories.

See `docs/verification/completion.md` for actual results and remaining review. Automated checks and screenshots do not establish human usability, aesthetic acceptance, cultural representativeness or production security certification.
The 0.3.0 delivery record is `docs/verification/consent-delivery.md`. Migration 2
preserves existing data; stop the old backend and start the new version to apply
it. The application does not restart servers or reset your data automatically.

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
command, status, exit code, timestamps and duration. Failures keep their nonzero
exit code and print a bounded excerpt. Full logs may contain anything emitted by
the check, so keep secrets out of arguments and fixture output.

Before handover, use `npm run check:runtime` (default
`http://127.0.0.1:3001`) or `npm run check:runtime -- http://127.0.0.1:5173`.
It reads `/api/health`, compares with package.json and fails for mismatched,
unreachable or invalid responses. It never starts/stops a server or changes data.
Matching versions do not prove identical source or built assets.
See [the development workflow](docs/development-workflow.md) for the implementation
loop, ignored recovery checkpoint and deferred commit-gate candidate.

## Design and limits

React/Vite renders the interface; Fastify owns every mutation, permission decision and sanitized response. A registry module contains shared-record behavior and SQLite queries. SQL files in `migrations/` are applied transactionally; databases with newer schemas are rejected. The synthetic generator is deterministic and independent of display names. See `docs/seed-baseline.md`, `GLOSSARY.md` and `docs/adr/`.

The authoritative design is **Design Handoff — AcholiWeb Local Prototype** in the attached Obsidian project folder. The supplied HTML and SRS are references. `docs/reference-departures.md` records the reduced field set and shortcuts. Hosting, real personal data, production authentication, live payments, files/BOQ libraries, AI/voice, staff HR, shared business editing, availability calendars, grant expiry and history are outside this milestone.
