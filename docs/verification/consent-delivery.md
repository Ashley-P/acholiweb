# Requests and consent delivery — 0.3.0

Scope: docs/consent-delivery-brief.md, approved 16 November 2026. Baseline commit
9b8e22af764daac6caa5ee4e6ef23633245e3be4; current branch master. Implementation
introduces schema 2 with baseline 1.0.0 unchanged. User data/server untouched.

## Observed development evidence

- Bundle HTTP first404 then201; independent decisions/disclosure and count verified.
- Family HTTP first404 then201; dynamic controller assignment, former-steward403,
  declined correction and explicit administrator resolution verified.
- Business HTTP first404 then201; mutual paid confirmation, hidden/default and
  role privacy, old-role retention and free withdrawal verified. Age edits that
  invalidate an active association now reject consistently with spouse integrity.
- Eight new HTTP journeys passed; all30 affected API/relative/consent tests passed
  in11.9s. Migration1 fixture upgraded through createApp preserves data/grants;
  close/reopen and reset observed through public HTTP. Evidence in
  .scratch/implementation/backend-evidence.md and referenced wrapper summaries.
- Inline-person browser test failed because a dialog existed instead of inline
  editing, then passed. Six focused real-browser journeys passed in18.5s for
  inline Save/Cancel, failed-save retention/navigation guards, protected siblings,
  proactive sharing, bundle/partial decisions/count and scoped blanket revocation.
- An initial concurrent build saw a temporarily absent Requests file plus a
  temporary backend type error. Both resolved before the successful build; this
  infrastructure/integration failure was not counted as a behavioural TDD red.
- Two new proposal tests initially expected completed proposals to remain under
  incoming decisions. Corrected those fixture expectations to inspect History,
  matching the separate completed view. Business passed; the correction result
  then passed when checked in the involved controller's retained History rather
  than treating administrator History as a global audit.

Desktop and390px mobile captures inspected: readable grouped decisions and inline
form validation, protected siblings and no document overflow. Initial native
select controls were undersized; matching form styling added. Empty profile
association panels removed while saved-work empty states retain their action.
The final Requests capture now waits for the partial decision's rendered result.

## Final checks and review

The complete `npm run verify` attempt took118,390ms: typecheck, all41 then-existing
integration/tooling tests across six files and production build passed. Browser
results were25/26 passed; the remaining adapted legacy test used the old action
label. An initial correction guessed a label incorrectly; inspecting the actual
`Send family proposal` label and rerunning that journey passed in13,780ms. All26
browser cases therefore have passing evidence across complete/focused runs; this
is not a claim that the original complete command returned zero.

Independent Standards review: zero actionable findings. Spec review: two P2
findings, both fixed and confirmed resolved. Nonempty escalation now preserves
labelled refusal/escalation/administrator explanations. Proposal details expose
the exact family type/direction/status/dates through sanitized names, including
correction history after deletion. Nine post-review consent HTTP journeys passed
in5,525ms (one new case,42 distinct integration/tooling cases in total); typecheck
passed4,127ms and build5,698ms. Both affected family UI journeys passed together
in17,464ms, with nonempty escalation and relationship details asserted. Broad
suites were not redundantly rerun after these bounded changes.

Evidence summaries:
- Complete attempt: `.scratch/verification/2026-11-16T01-57-10.374Z-e1d62fee-1fee-46b6-9ff7-cc8da3b682de/summary.json`
- Post-review HTTP: `.scratch/verification/2026-11-16T02-07-01.585Z-d0db3d9a-ff1e-4410-95ce-f60c00ea8bb1/summary.json`
- Post-review UI: `.scratch/verification/2026-11-16T02-08-21.887Z-d3611bfc-b697-47a6-8de4-bf30cdce0748/summary.json`

The read-only runtime check reported server0.2.0 versus project0.3.0. The user
must restart the backend before trying new routes; it was left running unchanged.
The user's database was never opened/reset by checks. Browser teardown left no
fixture directories/state markers. Automatic staging review rejected adding the
pre-existing untracked root glossary; its original contents were preserved and
new terms are committed separately in docs/consent-glossary.md.

Human usability, assistive-technology and cultural acceptance remain unverified.
Manual follow-up: try real decision grouping/findability, exact revoke previews,
family correction semantics, business consent/visibility with subscription off,
and long lists/keyboard or screen-reader use. Expected outcomes are the approved
scope, no unintended disclosure and clear recovery. No measured time-savings claim.
Previous0.2.0 verification remains historical, not evidence for new transitions.

## Follow-up — request name roles, 16 November 2026

User feedback identified unlabeled subject/requester names and a third, duplicate
subject name inside each access card. The request list now labels Information
about and Requested by, removes that duplicate, labels the reason, and keeps
profile navigation on the subject heading. Shared access uses Access granted to;
alternative information-type grouping retains both explicit roles.

Build/typecheck passed (5,350ms). Three affected browser journeys have passing
evidence: bundled partial decisions/group switching, own-only revocation, and
request approval/revocation/profile navigation. The first grouping assertion used
an exact getByLabel selector that included nested option text; using the actual
accessible combobox name corrected the test fixture, and the affected journey
passed in6,731ms. Desktop1440px and mobile390px final screenshots were inspected;
no horizontal document overflow. Backend permissions and saved data are unchanged.
The earlier dated reverse-brief ZIP remains its original historical snapshot.
