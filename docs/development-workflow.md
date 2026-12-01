# Development workflow

Use this sequence for implementation and debugging. The accepted brief owns scope;
the package scripts own the actual checks. Keep browser execution headless.

1. **Map once.** Inspect instructions and the [project index](<AcholiWeb - MOC.md>) and relevant project notes. Record the accepted
   scope, starting commit, affected files and existing test seams in the checkpoint.
   Read further when a dependency or failure requires it. Preserve unrelated work.
2. **Prove a complete path early.** Connect one representative action through the
   real application boundary before expanding the workflow or polishing it.
   For tooling, exercise the command as a subprocess, not private functions.
3. **Check fragile interactions immediately.** For interactive controls, exercise
   pointer activation, first-click submission, keyboard selection and dismissal
   when applicable. A screenshot complements behavioural checks.
4. **Iterate narrowly.** Run the affected HTTP test, browser journey or typecheck.
   If a focused check fails, record the symptom and rerun that case after
   diagnosis. Broaden coverage when the findings warrant it.
5. **Finish with checks that match the change.** Use the verification guidance below.
   Review the diff against the recorded baseline, resolve findings that affect the
   delivery and commit authorised work. Reuse evidence from the current change and
   repeat affected checks when later edits or unresolved concerns justify it.
6. **Check handover.** Compare the running backend version with the delivered
   version. Report a mismatch or unreachable server and the restart/start action
   needed. Leave processes and the user's database unchanged.

## Recovery checkpoint

Maintain `.scratch/implementation/checkpoint.md` at meaningful transitions. Keep it
short; it is ignored working state, not another tracked plan. Use this shape:

```markdown
# Current change
- Scope and boundaries:
- Starting commit and branch:
- Affected files and test seams:
- First complete path / next focused check:
- Current failure, evidence path and next diagnostic action:
- Completed checks, exact summary paths and remaining work:
```

When resuming, read the checkpoint and its referenced result before repeating
exploration. Working artifacts do not replace final project documentation. Retain
implemented, verified and human-accepted states separately.

## Choosing verification

Use focused checks by default. Verify the requested behaviour and the closest
likely regression at the boundary the change affects.

- **Documentation and copy.** Review the diff and check affected commands, links
  or wording as applicable.
- **Scoped UI or styling.** Inspect the affected view headlessly at representative
  sizes. Exercise the affected interaction if one changed.
- **Scoped application logic.** Run the relevant typecheck, HTTP cases or browser
  journeys. Include a representative end-to-end path when the change crosses
  layers.

Run `npm run verify -- check` for releases, changes whose effects span multiple
independent workflows, or when the delivery explicitly calls for it. Broaden
focused verification when a finding points to wider impact. Report which checks
ran and any relevant uncertainty.

## Verification evidence

Use `npm run verify -- <script> -- <arguments>` for the existing verification
scripts: `check`, `typecheck`, `test`, `build`, `test:e2e`. Omitting the script runs
`check`. Examples and setup remain in README.md.

Each run writes a unique directory below `.scratch/verification/` containing
`output.log` (complete stdout/stderr as received) and `summary.json` (command,
script/arguments, timestamps, status, exit code, duration and log path). Complete
checks also record each phase's timing/status/exit code and skipped later phases.
The complete runner typechecks once; standalone build remains typechecked. Console
output gives evidence paths and at most 900 trailing characters from each stream
on failure. Separate pipe delivery does not guarantee stdout/stderr chronology.

Read the summary first, then only relevant log sections. A `running` summary is
incomplete evidence, never a pass; interrupted runs may leave artifacts or test
processes requiring inspection. Artifacts are local and ignored, not a record of
which staged content has been verified. Log only the check's output; avoid secrets
in command arguments or fixture output. The wrapper does not redact logs.

The runtime check reads `/api/health` with a bounded timeout. Version agreement
does not establish source/commit or built-asset identity; same-version changes can
still require rebuilding the UI or restarting the backend.

## Test fixtures and local gate

Public browser journeys import `visitor-fixtures.ts` to exercise private cookies and lazy datasets. A separate disposable public launcher exposes a controlled clock for the idle-tab expiry check. The existing operator journeys use `fixtures.ts` and explicitly select internal review mode. Use an installed headless Chromium with access to the disposable loopback port.

Routine HTTP cases use tests/helpers/http-fixture.ts, defaulting to the compact
Scenario. Choose legacy or Population explicitly when the scenario requires it;
migration and baseline preservation retain dedicated tests. Both runners default
to two workers. Browser workers each own a dynamic-port server and registries;
multi-tab cases remain within one worker. Keep per-test resets. Browser artifacts
use testInfo.outputPath under a unique .scratch/browser-results run directory.

Install this checkout's pre-commit hook with npm run setup:hooks. It checks staged
whitespace, then working-tree types; a different existing local hooks path is
preserved. It never runs the full suite, reuses passing evidence or certifies the
exact index contents. Review the diff and verify the affected behaviour separately.
The implement skill instructs the agent to commit authorised work on the current
branch; the hook validates commits and does not create them. No push is implied.

For performance work, retain one unchanged baseline and run focused checks on
the affected stages. Choose final coverage using the criteria above. Compare
conditions and coverage before claiming savings. See README.md for
`npm run measure:registries` and its isolated registry observations.
