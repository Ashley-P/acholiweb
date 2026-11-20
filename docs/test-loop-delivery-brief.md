# Approved test-loop tooling delivery

Approved in chat on 16 November 2026. Starting point: commit
20709f3489671fa8263797b3f2b66ebdf33ad82b on master. Implement the three file-level
passes proposed after the registry retrospective, checking each stage.

1. Timing and smaller fixtures: remove duplicate typechecking from the complete
   check while retaining checked standalone builds. Record structured phase
   duration/status/exit codes in verification evidence. Share isolated HTTP
   fixtures with explicit Scenario/Population/legacy profiles; use compact
   Scenario data for suitable routine API, consent and relative tests, preserving
   legacy migration/baseline and Population coverage. Account for curated seed
   states rather than weakening assertions. Measure before/after timings.
2. Isolated parallel browser workers: each worker owns a server, dynamic loopback
   port and temporary registry directory; requests use that worker's address.
   Keep per-test resets and registry-context headers. Preserve multi-tab global
   registry behavior within a worker. Replace global fixed-port teardown with
   worker-owned graceful shutdown and validated cleanup. Start with two workers,
   isolate screenshots/measurement artifacts by run/worker, and verify isolation
   and cleanup. Keep checks headless and bounded to preserve the user's focus.
3. Guardrail and documentation: add a repository-local pre-commit gate for staged
   whitespace checks and working-tree typechecking, without repeating the full
   suite on commit. Add reproducible isolated registry measurements with explicit
   storage/cold/warm conditions. Update setup, verification workflow and project
   notes in `docs/`. Explain that automatic commits here come from the implement skill and
   linked workflow; do not change another project or global instructions.

Accepted test boundaries are existing subprocess CLI, public HTTP with isolated
SQLite files, and hidden/headless browser journeys. Add behavioral regressions at
those boundaries where useful. Run an unchanged baseline, focused checks after
each pass, then one final complete check. Independent Standards and Spec review
uses the pinned starting commit; fix/recheck findings and commit locally on the
current branch. No push. Preserve the six original untracked reference files and
all user databases/processes. Application behavior/version and SQLite durability
rules remain unchanged; this is development tooling. Speed gains are observations,
not guarantees. No automatic verification-result reuse framework is included.
