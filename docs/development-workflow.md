# Development workflow

Use this sequence for implementation and debugging. The accepted brief owns scope;
the package scripts own the actual checks. Keep browser execution headless.

1. **Map once.** Inspect instructions and relevant vault notes. Record the accepted
   scope, starting commit, affected files and existing test seams in the checkpoint.
   Read further when a dependency or failure requires it. Preserve unrelated work.
2. **Prove a complete path early.** Connect one representative action through the
   real application boundary before expanding the workflow or polishing it.
   For tooling, exercise the command as a subprocess, not private functions.
3. **Check fragile interactions immediately.** For interactive controls, exercise
   pointer activation, first-click submission, keyboard selection and dismissal
   when applicable. A screenshot complements behavioural checks.
4. **Iterate narrowly.** Run the affected HTTP test, browser journey or typecheck.
   After a failure, rerun that case first; broaden once it passes. Record the exact
   symptom and next diagnostic action. A missing runner is not a behavioural red.
5. **Finish once.** After implementation, run the complete check. Review the fixed
   diff against the recorded baseline, resolve findings and commit authorised work.
   Repeat affected checks when subsequent changes or unresolved concerns justify
   them. Recover existing results before rerunning a completed suite.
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

## Verification evidence

Use `npm run verify -- <script> -- <arguments>` for the existing verification
scripts: `check`, `typecheck`, `test`, `build`, `test:e2e`. Omitting the script runs
`check`. Examples and setup remain in README.md.

Each run writes a unique directory below `.scratch/verification/` containing
`output.log` (complete stdout/stderr as received) and `summary.json` (command,
script/arguments, timestamps, status, exit code, duration and log path). Console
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

## Deferred candidate

An automatic commit gate remains a separate decision. It must address whether
previous successful evidence covers the exact staged content and avoid needless
duplicate suites. No hook, CI job or verification-reuse infrastructure is included
here. Time savings remain unproven; observe first-path, diagnosis and finishing
time in later sessions before claiming improvement.
