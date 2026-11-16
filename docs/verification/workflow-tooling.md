# Workflow tooling — 16 November 2026

Scope: approved implementation-workflow handoff. Add a bounded workflow/pointer,
compact verification wrapper, read-only runtime-version check, package commands,
focused public-CLI tests and README instructions. Preserve existing check scripts
and application behaviour. No hooks, CI, automatic restarts or database changes.
Starting commit: `60b7a287e396e0322b0a53b8c186bc70a61bccda` on master.

The first subprocess regression failed before verify.mjs existed, then passed
with the fixture's exit code 7, complete saved output and faithful arguments.
The initial excerpt let noisy stdout crowd out the failure message because pipe
delivery order differs; separate bounded tails now preserve stderr evidence.
Success and missing-npm cases also pass. A Windows fixture initially retained two
case variants of npm_execpath; removing both before overriding fixed the fixture.

The runtime match test first failed before check-runtime.mjs existed, then passed
through GET /api/health only. Nine focused CLI/HTTP checks now cover success/failure
and logs, arguments with spaces, missing npm, matching/mismatched versions,
missing-version/malformed/error health responses, and an unavailable server.
Typechecking passed. The complete existing check ran once through `npm run verify`
and passed in 60,892 ms: typecheck, all 33 integration/tooling tests across five
files, production build and all 18 headless browser journeys. The summary and
full log are in `.scratch/verification/2026-11-16T00-09-05.169Z-ce2e2f3a-43d4-46b5-bd9f-bced15620a27/`.
Normal browser teardown left no fixture directories/state markers.

The read-only `npm run check:runtime` reported running/project version 0.2.0 at
http://127.0.0.1:3001. No server was restarted and no user data was changed.
Independent review used the staged change against the starting commit. Standards
found one low-priority duplication heuristic in the HTTP fixture lifecycle; a
shared listener/cleanup helper resolved it. Spec identified documentation still
being finalised; the completed vault note/MOC, evidence record and checkpoint
resolved it. Both reviewers confirmed zero remaining findings. No application
changes were requested.

After the fixture-only refactor, all nine affected tooling tests and typecheck
passed again through the wrapper (summaries below). The complete suite was not
repeated because production/tooling behaviour did not change in review.

- `.scratch/verification/2026-11-16T00-12-02.961Z-994685ae-ed0c-457e-93a0-8c66edb4dece/summary.json`
- `.scratch/verification/2026-11-16T00-12-05.933Z-52d1dc03-70a4-4bf0-af90-a88f8c4c0471/summary.json`

Application version remains 0.2.0; no runtime contract, dependency, schema or seed
change. Workflow usefulness/time savings remain unproven until later sessions.
