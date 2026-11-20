# AcholiWeb 0.1.0 implementation

Delivered locally on 15 November 2026. The accepted Design Handoff — AcholiWeb Local Prototype is implemented. Application version **0.1.0**, synthetic baseline **1.0.0**, SQL schema **1**. Repository: `E:/Projects/acholiweb`; local branch `master`, final implementation/review commit `3c64e9e5762ca911cd94c10a3ea103fb1b79768e`. No hosting, push or remote publication occurred.

## What works

The prototype has 500 synthetic people, 101 member accounts, 68 businesses and connected families. People and optional accounts are distinct; family links share person identities. Both account-creation paths, self/steward/admin record control, named restricted-field requests, approval/denial/revocation, subscriber-gated professional/business editing and retained saved-record access are implemented. Person edits feed discovery and the three initial visualisation purposes. Normal restarts retain edits; confirmed administrator reset restores the complete original baseline.

Run `npm ci`, `npm run build`, then `npm start` from the repository with Node 24.14 or later in the 24.x line; open http://127.0.0.1:3001. `npm run dev` starts Vite and Fastify without opening a browser. Only one backend can own a database file. Stop it before opening that file in a database tool or copying it.

## Verification and review

A complete pre-review check passed typechecking, 18 integration checks, the production build and 10 headless browser journeys. After review fixes, typechecking/build and 17 affected API/lifecycle checks passed again; the unchanged development-proxy check had already passed. All **11** final headless journeys passed, including the new category-grouping regression. Native dialog focus and representative desktop/mobile layouts were checked and saved pixels inspected. No visible test windows were opened.

Independent review found **0 Spec findings** and **3 low-priority Standards duplication observations**. All three were fixed and independently rechecked; none remain. Backend transactions and ancestry definitions are shared, and business category suggestions now match the seed catalogue.

Evidence lives in the repository: `docs/verification/completion.md`, `code-review.md`, `backend-tdd.md`, `browser-and-launch.md` and `sqlite-write-latency.md`. `README.md` owns setup/launch/reset instructions; `docs/reference-departures.md` records the reduced fields, workflows and restoration conditions. Historical research, ADR 0002 and the original handoff describe preparation-time verification limits; current runtime evidence is in the completion record.

## Implemented limits and review still needed

Demo identity switching does not authenticate the human operator. All data is invented; names and distributions have not received local cultural validation. Year-only ages are conservative through the 18th-birthday year. SQLite access is synchronous and file-backed access is exclusive WAL with FULL synchronization; this improved measured E: write latency while retaining FULL sync. The installed SQLite version and one-connection constraint are documented in ADR 0004.

Human usability, aesthetic acceptance, cultural representativeness, screen-reader behavior and real/hosted operation remain unverified. Live payments, production identity verification, BOQ/files, AI/voice, staff HR, shared business editing, calendars, grant expiry and history remain outside this milestone. Further visualisation exploration is deferred, not a delivery commitment.

The supplied HTML/SRS, glossary and earlier ADRs remain pre-existing untracked repository inputs. They were preserved rather than absorbed into the implementation commits. The as-built portable handoff and workflow retrospective are separate dated artifacts in this documentation home.