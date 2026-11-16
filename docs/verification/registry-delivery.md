# Registry delivery — 0.4.0

Approved scope: docs/registry-delivery-brief.md. Starting commit:
`c30d38c427a62d97c4549fe08fcec845c47cbd94` on master. Schema 2 is unchanged;
named Scenario and Population baselines each start at version 1.0.0.

## Development evidence

- Public registry discovery first returned 404, then 200. Six backend HTTP journeys
  cover selection, stale contexts, isolation, persistence, scoped reset, held
  accepted writes, client disconnect, corrupt metadata and failed targets.
  Initial focused checks took about 2.2s; typecheck about 2.8s. Details in
  `.scratch/implementation/registries-backend.md` and its wrapper summaries.
- Compact seed initially failed its expected 20-person assertion, then passed.
  Six seed HTTP journeys verify Scenario 20/5/10, Population 5000/1001/1009, valid
  curated proposal transitions, deterministic reset, reopen and wrong-profile
  byte preservation. Routine runs use compact fixtures; population checks are
  dedicated. Evidence: `.scratch/implementation/registry-seeds.md`.
- Browser selector test first failed because Registry was absent, then passed
  in 5.56s. Four registry journeys subsequently passed in 16.33s: guide/selector,
  cross-tab silent discard and saved-data isolation, missing-actor fallback,
  independent identities and delayed real-save callbacks across contexts.
  Public request fixtures use discovered context headers, preserving explicitly
  supplied stale headers for rejection checks rather than weakening production.
- Existing browser assertions were adapted from the old 500-person baseline to
  the new 20-person Scenario. Existing injected single-file HTTP fixture mode
  retains the original legacy seed for compatibility; it is not selectable in
  production. No old user database or running backend was changed by checks.

## Population measurements

One diagnostic sample on 16 November 2026 with Node 24.14.1, isolated project-drive
scratch files on E:, FULL-sync WAL and actor `a-review`. Requests use Fastify's
public HTTP injection, including query/projection/serialization but excluding
browser/network/render latency. These are observations, not speed guarantees.

| Operation | Observed milliseconds |
| --- | ---: |
| Scenario first creation | 433.0 |
| Population first switch/creation | 336.9 |
| Population warm server reopen | 4.1 |
| Complete person directory | 125.4 |
| Gulu person search | 131.0 |
| Insights | 270.4 |
| Henry's family | 7.3 |
| Businesses | 120.8 |

The complete person response was 1,519,582 bytes; businesses 299,660 bytes. Population
baseline counts were 5,000 people/1,001 accounts/1,009 businesses. Reopen restored the
Population selection. Full directory responses remain an important constraint
for future growth. A separate temporary-drive sample exists in
`.scratch/measurements/population-seed.json`; samples are not controlled filesystem
comparisons. The fixed project-drive record is
`.scratch/measurements/registry-project-drive.json`. Measurement files were isolated
and their database directories safely removed afterward.

A separate headless Chromium observation measured a warm Scenario → Population
switch through both tabs showing 5,000 people and the receiving tab rendering
nonempty geography, skills and business charts: 2,070.1ms at 1440×1000. This includes
cross-tab polling, real HTTP, assertions and two animation frames. It is one
observation without a speed threshold, not a benchmark guarantee. Evidence:
`.scratch/measurements/population-browser.json`, recorded at 03:37:20 UTC.

## Final verification and review

The complete check passed on 16 November 2026 in 71.921 seconds: typecheck,
54 integration/tooling tests, production build and all 30 headless browser
journeys. Evidence is the summary and log under
`.scratch/verification/2026-11-16T03-26-22.519Z-21e8f386-5113-4f3a-bb18-873637017c2c`.
Independent Standards review found no actionable violations. Spec review found a
partial-upload write-ordering edge case and missing keyboard/mobile guide checks.
Both were fixed and both reviewers confirmed zero remaining findings. Mutation
leases now begin at request arrival, so switching waits for an incomplete upload;
an aborted incomplete upload and malformed JSON release their leases safely.

After those fixes, all eight registry HTTP journeys passed in 2.513s and typecheck
passed in 2.968s. The two affected browser journeys passed in 10.784s, covering
native keyboard selection, Enter/Escape, focus restoration, mobile scrolling and
rendered Population charts. Evidence summaries:

- `.scratch/verification/2026-11-16T03-37-32.120Z-bdf9cc56-fa72-4265-af68-c39ec922c8e5/summary.json`
- `.scratch/verification/2026-11-16T03-37-56.595Z-050f168d-0e10-406f-acae-09efb197fa9e/summary.json`
- `.scratch/verification/2026-11-16T03-37-14.951Z-90ea8e1d-840c-4946-9b4a-986ebb7a7fd2/summary.json`

The suite now contains 56 integration/tooling cases and 30 browser journeys.
Evidence combines the complete check and focused follow-ups; no second complete
check is claimed. Final desktop/mobile controls, guide and completed Population
charts were inspected from saved screenshots in `.scratch/captures/registries`.
Human usability, assistive-technology and cultural acceptance remain pending.

The read-only runtime comparison found no reachable backend at
http://127.0.0.1:3001/api/health. No process was started or restarted. Build and
start the delivered app using README.md before trying the new controls.

The requested retrospective is recorded in `docs/verification/registry-retro.md`.
No hook, CI job or global instruction was installed or changed.

## Standards

Zero actionable findings. The documented ownership, preservation, reset and
headless-check rules are followed. The bounded recheck confirmed that upload
cleanup and the new regression checks retain those rules. Retained legacy-count
and actor-header documentation ambiguities were clarified.

## Spec

Zero remaining findings. The initial review identified the partial-upload
ordering defect and missing keyboard/mobile guide evidence. Their corrections
and focused evidence were independently rechecked. No scope creep was found.

Remaining findings: Standards 0 (no worst issue); Spec 0 (no worst issue).
