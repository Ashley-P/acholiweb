# Registry delivery retrospective — 16 November 2026

Scope: the 0.4.0 registry implementation and its review fixes, against starting
commit c30d38c427a62d97c4549fe08fcec845c47cbd94. This records environment candidates;
it does not authorise another tooling implementation.

## Evidence and result

The complete check passed once in 71.921s: typecheck, 54 integration/tooling cases,
build and 30 headless browser journeys. Review exposed a real request-upload race
and incomplete keyboard/mobile guide evidence. Eight affected HTTP cases then
passed in 2.513s, typecheck in 2.968s and the two affected browser cases in 10.784s.
Both independent review axes ended with zero remaining findings. Exact evidence
and runtime limits are in registry-delivery.md.

Compact new HTTP fixtures and a shared browser context adapter were useful. The
adapter kept old browser journeys compatible with strict registry headers without
weakening production checks. Public streaming HTTP regressions now cover the
upload/abort boundary that ordinary completed-body injection did not exercise.
Saved screenshots were refreshed after charts finished, rather than accepting a
loading-state capture. Those improvements are already part of this delivery.

These observations do not establish a speed improvement over earlier releases:
the scope, case counts, caches and filesystem conditions differ.

## Environment candidates, in priority order

1. **Add an automatic gate around the existing checks.** package.json already has
   typecheck, integration, build and headless checks, but this repository has only
   sample Git hooks, no configured hooks path and no CI workflow. Passing evidence
   currently depends on the agent running the right command. This standing gap
   was already deferred in development-workflow.md; it remains open. Choose a
   small local hook or CI gate appropriate to how the repository is used, and
   avoid an extra full suite on every commit. Do not build evidence-reuse machinery
   before deciding what the gate must guarantee. No gate was installed here.

2. **Expose phase timing in scripts/verify.mjs.** The wrapper preserves complete
   logs and a useful total, but a complete check's summary has no structured timing
   for typecheck, integration, build and browser phases. This run's log shows
   integration around 20s and browsers around 42s; "tests are slow" is too broad
   a diagnosis. Add compact phase status/timing while keeping the full log hidden,
   then optimise the measured bottleneck. Retain one complete finishing check and
   use focused follow-ups after review, as done here.

3. **Measure legacy-fixture cost before migrating routine tests.** api.test.ts,
   consent-http.test.ts and relatives.test.ts still use the legacy 500-person
   single-file seed, while production now starts with 20. Profile these files
   before moving unrelated cases to explicit Scenario fixtures. Keep dedicated
   legacy preservation/migration and Population coverage; some cases rely on
   their existing fixture states. New registry cases already separate compact
   routine paths from 5,000-person checks. Savings are plausible, unmeasured.

4. **Keep performance observations reproducible.** The project-drive API sample
   used an ignored one-off helper; the browser test now emits a separate render
   sample. If performance becomes an ongoing task, give the existing sampling
   procedure a bounded command with recorded drive, cold/warm state, actor and
   endpoint/render boundary. Do not turn one observation into a strict timing
   assertion or add a benchmark framework for this feature alone.

No new coding standard, global instruction or skill rule is justified by this
session. The concrete correctness gap now has executable regressions. Human
acceptance remains separate from automated checks and screenshot inspection.
