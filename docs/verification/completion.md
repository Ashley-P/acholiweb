# AcholiWeb 0.1.0 verification

The [0.12.1 Family Explorer delivery](<../releases/Implementation - GoAcholi256 0.12.1.md>) records the current mouse, keyboard, touch and visual checks. The [0.12.0 visitor demo delivery](<../releases/Implementation - GoAcholi256 0.12.0.md>) records independent-browser, expiry, permission and phone evidence. The earlier acceptance record below describes internal review mode.

15 November 2026, Europe/London. Application 0.1.0, baseline 1.0.0, SQLite schema 1. The approved local-prototype implementation is complete and automated verification passed. Independent standards/spec review found three low-priority Standards observations and no Spec findings; all three observations were fixed and independently rechecked. No findings remain. See code-review.md.

## Complete pre-review run

`npm run check` exited 0 after:

| Check | Observed result |
| --- | --- |
| TypeScript | Passed across application, scripts, configuration and tests. |
| Vitest | 3 files, 18 integration checks passed; 6.39 seconds reported. |
| Production build | Passed; Vite built the React interface and TypeScript checked it. |
| Headless Playwright | 10 journeys passed; 29.1 seconds including setup/teardown. |

Browser checks used the built interface, actual Fastify backend and isolated file-backed SQLite on E:. No test used the default user database. Chromium ran headless; no browser/report/trace window was opened. Final test-server cleanup completed and historical disposable browser/development databases were removed. Node's expected experimental SQLite warning and the test runner's color-environment warning are not new product failures.

## Verification after review fixes

Typechecking and the production build passed again. The 17 affected API/database-lifecycle checks passed; the previously passed development-proxy test was unaffected. All **11 headless browser journeys passed in 25.0 seconds**, including a new actual red-to-green regression for category suggestions feeding the existing business-sector aggregate. Independent source rechecks confirmed all three review findings resolved. No further application changes followed this verification.

The dependency installation audit reported zero known vulnerabilities after replacing the initially flagged static-server/test-runner versions. The lockfile records the installed versions. This is an advisory result at installation time, not a permanent security guarantee.

## Acceptance evidence

| Handoff purpose | Evidence |
| --- | --- |
| Local setup and connected backend | Built-app HTTP/browser journeys; separate documented development launcher/write/read smoke passed through Vite after fixing Host preservation. |
| Repeatable 500-person baseline | HTTP bootstrap and exact before/after reset snapshots; deterministic seed audit and useful review actors. |
| Account creation and switching | Both account paths, no duplicate person on link, control transfer, acting-identity switch and reload retention. |
| Connected edits | Person edits appear in searches and exact residence/home-area drilldowns; professional/business changes remain discoverable. |
| Persistence | HTTP close/reopen and public database lifecycle test retain edits. |
| Authority | Self/steward/admin checks; invalid cross-account relationship edits rejected by backend and shown as retained-draft UI errors. |
| Restricted disclosure | Separate request/decision actors exercise approval, denial and revocation; unauthorized JSON/search/family/professional/aggregate projections omit protected values. |
| Subscription | Creation/editing gated; saved owned records remain readable when off; family/consent actions remain free. |
| Family integrity | Self-links, duplicates, ancestry cycles, invalid dates and later age/link invalidation rejected; shared parents and derived grandparents exercised. |
| Complete confirmed reset | Restores original people, accounts, stewardship, links, professional/business data and requests/grants; experimental identities become invalid. |
| Three visualisation purposes | Recenterable family explorer, residence/home-area bars and skills/business breakdowns with exact clearable drilldowns. |

## Rendered observation and limits

Saved desktop overview/family, restricted-person, requests and saved-business states were visually inspected at 1440-pixel width. A 390×844 mobile viewport was also captured and inspected; the main document did not overflow horizontally. Native dialog focus/close restoration and zero uncaught page errors are covered in the representative journey. Mobile navigation intentionally scrolls horizontally within its own strip. These are agent observations and automated assertions, not human usability or accessibility certification.

Known deliberate limits: password-free actors are not authentication; birth-year-only identities remain restricted through the 18th-birthday year; synthetic distributions are not demographic/cultural evidence; database access is synchronous and single-process; file-backed WAL keeps FULL synchronization and exclusive access. See `sqlite-write-latency.md` for the reproduced latency failures, measured correction and installed SQLite constraint. Initial regression failures and fixture/tooling errors remain recorded in backend-tdd.md and browser-and-launch.md rather than erased.

Human usability, visual acceptance, cultural review, screen-reader behavior, real participants, production authentication, hosting, live payments and hardware power-loss behavior remain unverified or outside scope. The prototype does not claim the SRS's production security/accessibility certifications.
