# Development workflow tooling

## Test-loop improvement — 16 November 2026

The approved three-pass update adds structured check-phase timings, compact
routine HTTP fixtures, two capped workers per runner and isolated dynamic-port
browser servers. Browser artifacts are unique per run/test. The local commit gate
checks staged whitespace and working-tree types without repeating the suite.
Reproducible isolated registry measurements are available through
`npm run measure:registries`. Application 0.4.0 and its schema/baselines are unchanged.

Each pass passed focused checks. After review-driven Windows startup/cleanup
fixes and three additional regressions, the final complete check passed 65
integration/tooling cases and 30 headless browser journeys in 48.820s, versus a
fresh unchanged 74.392s observation: approximately 34% less elapsed time. An
earlier run without the added regressions took 40.335s. PC load and caches were
uncontrolled; timings are observations. Both review axes confirmed zero remaining
findings. Evidence: `E:/Projects/acholiweb/docs/verification/test-loop-delivery.md`.

Committed locally on master as `f61d6f0`. The installed gate passed during the
commit; no push was requested or performed. Runtime health matched 0.4.0.

AGENTS.md links the development workflow. The implement skill explicitly
instructs the agent to commit authorised work on the current branch; the hook
validates a commit but never creates one. Other projects and global configuration
were left unchanged.

## Original tooling delivery

Implemented on 16 November 2026 from the approved workflow handoff. This changes
development tooling, not the application; its version remains 0.2.0.

The repository's docs/development-workflow.md owns the implementation loop: map
once, prove a complete path early, test fragile interactions immediately, iterate
with focused checks, finish with a complete check/review/commit, and verify the
running version at handover. AGENTS.md links to it. A short ignored checkpoint
preserves scope, paths, failures and verification status across context recovery.

`npm run verify` wraps the existing complete check; focused scripts and arguments
are supported. Full output and a machine-readable summary remain in ignored local
logs, while console output stays short and failures keep their exit codes.
`npm run check:runtime` reads health/version only; it never restarts the server or
changes data. Version agreement does not prove source or built-asset identity.

Nine focused subprocess/isolated-HTTP checks passed. The complete check passed:
33 integration/tooling tests, 18 headless browser journeys, typechecking and build.
The actual local backend reported the matching 0.2.0 version. Independent review
resolved a test-fixture duplication heuristic and the documentation completion
gap; Standards and Spec both confirmed zero remaining findings. The affected
nine tests and typecheck passed again after the fixture refactor. Evidence is in
E:/Projects/acholiweb/docs/verification/workflow-tooling.md.

An automatic commit gate remains a candidate requiring a separate decision about
checking exact staged content and avoiding duplicate suites. No hooks, CI,
global skills or persistent memory were changed. Time savings remain unproven.
