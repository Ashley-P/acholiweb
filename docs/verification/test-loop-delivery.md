# Test-loop tooling delivery — 16 November 2026

Approved scope: docs/test-loop-delivery-brief.md. Baseline commit:
20709f3489671fa8263797b3f2b66ebdf33ad82b on master. This is development tooling;
application 0.4.0, schema 2 and all production registry behavior remain unchanged.
The original six untracked reference files and user's databases are preserved.

## Stage checks

The unchanged full baseline passed in 74.392s: 56 integration/tooling cases,
typecheck/build and 30 headless browser journeys. Vitest reported 19.99s and
Playwright 44.2s. Summary:
`.scratch/verification/2026-11-16T03-50-08.471Z-d8065ffc-5312-4a45-bfb4-d8a72fcefc45/summary.json`.

Pass one added the public check command and phase reporting, with a failing
subprocess test followed by passing evidence. It migrated routine API/consent/
relative cases to compact file-backed fixtures, keeping legacy preservation and
raw version-one migration coverage. One new legacy count assertion was corrected
from 69 to the actual 68 businesses; the original expected person/account counts
were retained. The five affected files passed in 7.556s and typecheck passed.
Evidence:
`.scratch/verification/2026-11-16T03-55-58.536Z-9777988d-01bb-46ed-b288-1eea6560baa2/summary.json`.
Two capped file workers then passed the four HTTP fixture suites in 2.348s;
the default was updated to that cap. This is a bounded observation, not a claim
that workers alone caused the final speedup.

Pass two passed the real two-server isolation/cleanup check in 4.443s, typecheck,
and all six focused registry/profile journeys on two browser workers in 17.562s.
These retained multi-tab switching, silent discard, identity fallback and delayed
save callbacks. Browser artifacts moved to unique run/test output paths.
Evidence summaries:

- `.scratch/verification/2026-11-16T03-59-53.766Z-44153ec0-0947-4559-a73c-d18d0077f931/summary.json`
- `.scratch/verification/2026-11-16T03-59-53.132Z-cc4f52b8-9520-4785-a7bd-6437d02a6a9b/summary.json`

Pass three passed real Git commits in disposable repositories: valid commits,
working-tree type failure, staged whitespace failure and preservation of a
different hooks path. Two cases took 3.671s. The actual local hook was installed
using npm run setup:hooks; no global Git configuration or other project changed.
Typecheck passed after tightening the measurement request payload type.
The measurement command ran on isolated E: files, verified 5,000 people and
removed its database directory. Report:
`.scratch/measurements/registries-2026-11-16T04-04-23.228Z-7ae7546e-ec3a-40dc-8bf3-046453745ddd.json`.
It overlapped a tooling test, so its timings are not an uncontended benchmark.

## Initial complete result

The final complete check passed in 40.335s. Phase durations, including command
startup: typecheck 2.839s, integration/tooling 9.742s, client build 1.336s,
headless browser 26.071s. Summary:
`.scratch/verification/2026-11-16T04-06-05.442Z-a88f6961-9579-4a5e-b97c-5b444abd35ba/summary.json`.

That is approximately 46% less elapsed time than the fresh baseline observation,
with added tooling/isolation coverage. Both runs used Node 24.14.1 on this machine;
caches and other PC work were uncontrolled. This is evidence for this delivery,
not a guaranteed time budget or an isolated attribution to any single change.
No assertions, SQLite FULL-sync behavior, privacy rules or test resets were
removed to obtain the result.

## Review fixes and delivered result

Review found two Windows failure paths: failed spawn can emit close without exit,
while explicit IPC disconnection can emit exit without close. Waiting for only
one event could hang startup. Hard-killing on a readiness failure could also
leave the opened database directory. The parent now owns the validated directory
before spawning, settles both lifecycle events, requests graceful disconnection
with a bounded fallback, and removes its own files after termination. The launcher
also handles losing its parent during initialization.

A subprocess first reproduced the failed-launch hang, then the four worker cases
passed in 6.844s: missing executable, early timeout, lost readiness after the real
server opened SQLite/listened, and two normal independent servers. Typecheck
passed in 3.257s. No diagnostic instrumentation remains. Focused evidence:
`.scratch/verification/2026-11-16T04-17-17.010Z-5136256d-786f-41c0-99c8-b86e148e11b2/summary.json`.

A final complete measurement was warranted by these lifecycle changes and three
new regressions. It passed all 65 integration/tooling cases and 30 headless
browser journeys in 48.820s: typecheck 2.959s, integration/tooling 12.243s, build
1.274s and browsers 31.969s. Summary:
`.scratch/verification/2026-11-16T04-17-55.632Z-ee5df7c0-dd93-4d1e-b163-cebc8a7bff7c/summary.json`.
This final observation is about 34% shorter than the unchanged 74.392s baseline;
the earlier 40.335s observation does not include the added regressions. Browser
timings also varied. No stable speed guarantee is claimed. Worker/probe database
directories were cleaned. Runtime health matched 0.4.0; no user process changed.

## Standards

No documented standard or actionable smell violations. The initial failed-spawn
lifecycle finding was fixed and independently rechecked: zero remaining findings.

## Spec

The initial startup-failure cleanup finding was fixed, exercised through lost
readiness after real initialization, and independently rechecked. The three
passes match the approved scope; no assertion weakening or scope creep found.

Remaining findings: Standards 0 (no worst issue); Spec 0 (no worst issue).
