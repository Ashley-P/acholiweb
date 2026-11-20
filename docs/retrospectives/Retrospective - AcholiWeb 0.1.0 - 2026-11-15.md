# AcholiWeb implementation workflow retrospective

15 November 2026. This retrospective covers the current implementation, verification and independent review of AcholiWeb 0.1.0. The most useful remaining environment improvement is to make the existing complete check run automatically. The session also showed why a development launch needs its own integration check and why slow filesystem writes need measurement before changing browser assertions.

## Improvements to consider in priority order

### 1 Wire the existing check into a guardrail

**Priority: high. Status: proposed. Scope: this repository, with the same decision useful for other coding projects.**

`package.json` already defines `npm run check` as typecheck, integration tests, production build and headless Playwright. The repository has no configured `core.hooksPath`, no active non-sample Git hook and no `.github/workflows` directory. A developer can therefore commit without running the available checks. The missing guardrail is the finding; another check script would duplicate work already implemented.

A concrete next step is a versioned repository-local pre-commit hook invoking `npm run check`, with the one-time Chromium installation in setup instructions. Its expected local cost is roughly the complete check observed in this session, rather than an instantaneous commit. If a remote CI service is chosen later, the same command can be its job. No hook or CI service was installed during the retrospective, and no remote service is assumed.

### 2 Test every documented launch path

**Priority: medium. Status: fixed here; retain the pattern for other web projects.**

The built-app browser journeys passed while writes through the documented Vite development proxy failed with 403. Vite's string shorthand rewrote Host, conflicting with the backend's local-origin guard. The permanent `tests/dev-proxy.test.ts` now exercises the actual checked-in proxy configuration with isolated ports and database. It produced a real 403-to-201 regression cycle, and the original development-launch write/read smoke then passed.

For another project, a passing compiled app should be accompanied by a representative check through each distinct documented launcher or proxy. Keep that check at the public HTTP interface. This repository's regression is already included in `npm test`; it needs wiring into the guardrail above, not another test that reasserts configuration constants.

### 3 Measure the actual storage path when mutations stall

**Priority: medium. Status: diagnosed and corrected here.**

Two previously green browser journeys later exceeded their existing five-second assertions. Traces showed real successful responses arriving late. A minimized HTTP probe reproduced the delay without a browser: E: rollback-journal writes had a median of 3,645 ms, versus 6.19 ms in C: temporary storage, while reads stayed fast. WAL with FULL synchronization reduced the measured E: median to 858 ms. NORMAL was measured but not selected. The exact hardware/filter/load cause was not established.

The application now uses exclusive WAL with FULL synchronization, with a permanent public lifecycle regression. The original two failing journeys passed with unchanged assertions. The connection policy also accounts for the installed SQLite 3.51.2 concurrent-WAL limitation. This is a useful cross-project diagnosis pattern: measure the real persisted path and compare read controls before increasing timeouts, changing UI state logic or selecting a weaker durability setting. These small samples are diagnostic evidence, not a general benchmark.

### 4 Establish runnable tooling before counting a TDD red result

**Priority: medium. Status: process improvement for future implementations.**

The first bootstrap test was written early, but its first run failed because Vitest was not installed. It passed after the dependencies and initial backend were available. That was not a behavioral red result. The later privacy, relationship, query, origin, database lifecycle, chart-navigation and category-grouping regressions did produce actual failing assertions before fixes; the verification notes distinguish them.

For future work, establish the minimal package/runner and one runnable public-interface slice before describing the loop as test-first. Parallel work can continue on independent contracts or source assessment while dependencies install, but a missing runner cannot demonstrate the requested behavior is absent. Use fail-fast dependency fetch settings when a sandbox's DNS is unavailable, then take the supported approval path. Audit newly selected versions while establishing the lockfile; this session's initial advisories were resolved with compatible patched packages, and npm reported zero known vulnerabilities afterward.

### 5 Give shared test infrastructure one owner during a run

**Priority: low. Status: practical harness fixes implemented; coordination improvement remains.**

Windows process termination initially bypassed signal cleanup and left disposable browser databases. The harness now has a test-launcher-only graceful shutdown endpoint and waits for actual fixture-directory removal, so an unresponsive event loop is not mistaken for a stopped server. The final runs left no new fixture directory, and historical disposable databases were removed after their paths were verified inside project scratch storage.

The root also updated shared teardown infrastructure while a worker's run was in progress. That run reported no teardown error, but the overlap could have paired an old launcher with a new teardown module. Future delegation should explicitly acquire the test-port/infrastructure lease, wait for a reported release, make the change, then resume. Independent database/backend/frontend ownership and a shared contract helped this session; shared harness files need the same discipline.

## Tool economy and navigation

The vault MOC led directly to the self-contained handoff. Existing glossary/ADR pointers were adequate, so another navigation document or a larger global AGENTS.md is not warranted. Repository AGENTS.md was updated with real commands and fixture rules after they existed.

The first full SRS extraction produced more output than was useful and initially hit a Windows console encoding mismatch. Scoped paragraph/table extraction with the bundled Python runtime and `-X utf8` was more effective. On PowerShell, pass a directory plus `rg -g` patterns instead of relying on wildcard expansion in path arguments. These are reusable invocation improvements, not reasons to add product documentation or a custom linter.

The independent Standards review caught three concrete duplication issues, including category labels that split chart bars. Shared catalogue/transaction/ancestry owners and a behavioral grouping regression resolved them. No reviewer failure justifies a new CODING_STANDARDS.md rule from this session. Mechanical behavior is better protected by the existing checks and their missing automatic gate.

## What to keep

Keep the approved handoff as the delivery contract, delegate files and responsibilities explicitly, and use fresh independent Standards and Spec reviews. Keep implemented, verified and human-accepted states separate. Preserve actual failures and diagnosis results rather than reporting only the final green run. The final evidence is 18 integration checks in the complete pre-review run, 17 affected checks after refactoring, and 11 final headless journeys, plus the build/typecheck and independent source rechecks.

No measurement in this session establishes agent cost or time savings. No global instruction, skill or persistent memory was changed as part of the retrospective. The guardrail proposal remains a concrete candidate for the next workflow improvement.

## Primary evidence

- Repository `package.json`, hook configuration and workflow-directory inspection.
- `docs/verification/completion.md` and `code-review.md`.
- `docs/verification/backend-tdd.md`, `browser-and-launch.md` and `sqlite-write-latency.md`.
- Current-session command results, regression failures, reviewer reports and agent coordination messages.