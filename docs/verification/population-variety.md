# Population variety — 0.4.1

Scope: docs/population-variety-brief.md. Starting commit f61d6f0 on master.
The old public HTTP seed produced only 245 distinct names across 5,000 records.
A focused assertion reproduced that problem before the generator changed.

Population baseline 1.1.0 has 5,000 distinct full names. Of 4,980 background people,
3,984 (80%) live overseas across 59 cities in 42 countries; 996 live in Uganda.
The 20 core records, accounts, family/consent state and Scenario/legacy seed data
remain unchanged. Privacy still masks protected identities for ordinary viewers;
names are not constrained to be unique for user-created records.

Application is 0.4.1, schema remains 2, Scenario/legacy baselines remain 1.0.0.
Existing Population 1.0.0 data remains intact and reports its actual baseline
until an explicit Population reset. Normal startup never reseeds an existing file.

Focused checks passed: Population uniqueness, cross-continent residence coverage,
unchanged core records, exact reset determinism, compact/legacy/API behavior and
typecheck. The relevant HTTP files passed in 3.354s before the extra old-baseline
reopen assertion was added. All six seed cases subsequently passed in 3.158s,
including old-version metadata and saved edit preservation. The first complete
attempt stopped at typecheck on a duplicate test import; it was corrected before
the passing run below. No dependency versions changed: only the root package and
lockfile project version were advanced.

The complete check passed in 47.460s: typecheck, 65 integration/tooling cases,
client build and all 30 then-existing headless browser journeys. Evidence:
`.scratch/verification/2026-11-16T04-36-28.059Z-2c5f7a60-9401-4831-aab2-0ae00d4fdee5/summary.json`.

## Standards

No actionable violations or maintainability findings; the bounded UI follow-up
was independently rechecked with zero remaining findings.

## Spec

Review found that reset wording used the saved baseline version rather than the
available reset target. The administration card and confirmation now use the
active descriptor's version. A browser metadata fixture reproduces an older
Population response and verifies both labels; real old-file preservation is
tested separately through HTTP. The initial failing browser case passed after
the correction. Checked build passed in 4.305s; the focused case passed in 4.198s:
`.scratch/verification/2026-11-16T04-39-13.286Z-603537b4-ce71-449f-ad85-15eded8e8b0c/summary.json`.
Spec re-review confirmed zero remaining findings. There are now 31 browser cases
with passing complete/focused evidence; no second complete run is claimed.

Remaining findings: Standards 0 (no worst issue); Spec 0 (no worst issue).

All automated checks use isolated data and hidden/headless execution. No user's
data was reset and no process restarted. Final human acceptance remains pending.

Runtime comparison found the user's backend still on 0.4.0. Restart it to load
0.4.1, then use the administrator's explicit Population reset to adopt seed 1.1.0.
That reset discards only Population experiments; no reset was performed here.
