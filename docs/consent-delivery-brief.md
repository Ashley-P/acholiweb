# Approved delivery — Requests, sharing and relationship consent

Approved 16 November 2026; implementation mode Delivery. Existing AcholiWeb 0.2.0
TypeScript/React/Vite/Fastify/node:sqlite stack. Starting commit for this work:
9b8e22af764daac6caa5ee4e6ef23633245e3be4 on master. Inspect AGENTS, [project index](<AcholiWeb - MOC.md>),
glossary and relevant ADRs. Follow docs/development-workflow.md. The complete
inline design handoff in the originating chat is authoritative; this records its
executable scope for independent review and recovery.

## Approved outcomes

- Unified Requests centre: access bundles, family addition/correction proposals,
  business association/role proposals, type filters, incoming/outgoing/history
  and separate informational updates. Persistent sidebar highlight/count means
  actionable items: one partially undecided access bundle counts once, each
  actionable proposal once; opening does not clear it, updates do not count.
  Ordinary proposals go to current controllers, not every capable administrator.
- Access bundles: select several eligible restricted fields for ONE person,
  submit one reason; per-field approval, denial and revocation remain. Organise
  subject person -> requester -> fields, alternative field grouping and status/
  field filters. Never disclose hidden field values through grouping.
- Proactive named grants on own/stewarded records: exact subject/recipient/fields
  preview, recipient update, same review/revocation interface as requested grants.
  Only existing email/phone/protected-minor identity categories; no public sharing.
- Individual and scoped group revoke with exact preview. Blanket revoke is ONLY
  the acting member's own person. Each stewarded person has separately scoped
  revoke-all; no silent cross-person expansion. Revoking grants does not remove
  legitimate controller access, deny pending requests or prevent future requests.
- Family additions require other current controller approval unless actor controls
  both. Accountless person controller is steward. Pending/declined is not a link.
  Preserve atomic new-relative creation/linking and all age/date/ancestry rules.
- Either endpoint controller may mark a current spouse Past immediately and
  notify the other; optional dates/history remain. Incorrect existing links use
  correction proposals: other controller agreement, or explicit administrator
  escalation AFTER refusal. Existing link stays until resolution. Administrator
  sees both explanations. Single canonical shared relationship; no duplicate sync.
- Business associations: adult account-linked people acting for themselves;
  either person/manager proposes, both confirm association and optional role.
  Changes to role require proposal; last agreed role stays until approved.
  Person controls Hidden (default), named Associate (no role), named role.
  Manager cannot override visibility. Hidden data omitted from ordinary listing
  responses. Either side ends immediately, notifying other; retain ended history.
- Subscription required to propose/confirm associations or role changes and to
  reveal MORE association information. Reading, declining/cancelling, reducing
  visibility/hiding and ending remain free. Lapse preserves existing associations
  and roles. Existing business profile editing gates/browsing rules stay.
- Family/business proposal decline/cancel while pending; retain involved history;
  explicit new resubmission; no automatic expiry. Recheck current authority before
  acting. On account claim/steward reassignment keep explicit grants, pass pending
  decisions to current controller, remove former steward's automatic access.
- Inline existing person/profile editing: Edit -> Save/Cancel; failed input
  retained, unsaved-work guard. Account creation/switching remains separate.
- Creator stewardship already exists: preserve and expose it understandably.
  Siblings get dedicated group derived from shared recorded parent, deduplicated,
  selected person excluded, no inferred full/half labels, privacy remains.

## Constraints and completion

Persist backend authority, privacy, subscriptions and transitions, explicit SQL
migrations without resetting user data. No family/business connection grants
personal information automatically. Notifications/history use sanitized labels.
Routine modules, UI, routes, schema and implementation sequence delegated to Codex.
Escalate newly discovered consequential decisions with options/recommendation;
continue independent authorised work. Use semver convention for new capability.

Only tests at agreed public HTTP seams using isolated SQLite, plus hidden/headless
browser journeys. Prove representative complete paths early, test fragile first
click/keyboard/dismissal behaviour immediately, focused checks while iterating,
typecheck regularly, complete check at end, Standards/Spec review against starting
commit, resolve findings, local commit on current branch, read-only runtime check.
Update README/changelog/contracts/domain decisions/project notes in `docs/`. Human usability,
assistive technology and cultural acceptance remain separate pending judgments.
After delivery use reverse-brief to create factual report and evidence ZIP.

## Document later / excluded now

Future onboarding review of inherited grants/pending decisions is already recorded
in [Project Direction](<design/Project Direction.md>); no onboarding infrastructure now. Richer relative
discovery/profile cards, associations for accountless/minor people, anonymous
staffing counts, public sharing/broader visibility are future exploration only.
No external notifications, expiry, production auth, identity verification, live
payments, duplicate-person merging, global skills/memory, hooks, CI or unrelated
workflow-tooling changes. Preserve unrelated user/reference files and user DB.
