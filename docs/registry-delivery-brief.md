# Approved delivery — Scenario and Population registries

Approved 16 November 2026. Mode: Delivery. Starting commit:
c30d38c427a62d97c4549fe08fcec845c47cbd94 on master. This scope record supplements
the complete inline Design Handoff in the originating chat.

## Registry contents

Create two clean, persistent, independent registries. Scenario demo uses the
smallest practical cast covering every current workflow. Population demo targets
5,000 total synthetic people, including the same core characters and scenarios.
All people, accounts, family links, professional/business records, requests,
grants, proposals, associations, updates and subscription flags are independent.
Each registry has its own complete reset baseline and keeps edits on restart.

Codex chooses the compact cast through a scenario-coverage map. The existing
20 core people and five curated accounts are self-contained; business generation
currently assumes 60 accounts and needs adapting. Seed valid ready-to-inspect
requests, grants, family corrections and pending/confirmed business associations,
plus working paths for performing scenarios. Background generation must not flood
core decision queues. Fictional distributions are not demographic claims.

## Selection and switching

Put a labelled Registry selector near the demo-identity control; show the active
registry throughout the app. Any valid demo actor can switch. One SERVER-WIDE
selection applies across connected tabs/browsers, initially Scenario demo and
persisted across server restarts. Propagate later changes to other clients.

Successful switches silently discard unsaved drafts, close editors, clear person
selections and filters, and return all tabs to Overview. Keep tab-local identity
behaviour: retain the current actor if valid in the destination, otherwise Henry.
No global identity synchronisation or identity-history feature is required.
Other existing unsaved-work guards remain.

Submitted saves/resets finish in their original registry BEFORE switching commits.
Never redirect a write using a changed global value. Validate/open the destination
first; failure retains the current registry and shows an error. Capture registry
context per operation, invalidate stale responses and prevent same-ID records or
caches leaking across registries. Administrator-confirmed reset names and restores
ONLY the active registry; capture its target under concurrent switching.

## Guide and old data

Add a concise read-only in-app guide near the selector: identity, starting state,
action and expected result. Contextualise the active profile and explain when a
scenario assumes its reset baseline. Opening the guide performs no actions/reset.
Document the same coverage.

Leave the current default or configured old database intact, unused and unlisted.
Do not carry its experiments into either new registry. No third Existing demo
choice, deletion, overwrite or automatic conversion. New configuration must not
accidentally select the old file.

## Architecture and authority

Retain TypeScript/React/Vite/Fastify/node:sqlite, explicit migrations, existing
privacy/authority/consent/subscription/age rules, FULL synchronization and one
exclusive owner per SQLite file. Codex chooses module/file layout, lifetimes,
baseline metadata/versioning, request scoping, client propagation and routine UI.
Registry and consent operations must share the correct database context; swapping
one private handle leaves other modules on the wrong registry. Keep global
selection separate from resettable contents.

Measure population generation, opening, browsing and existing visualisations.
Record counts, conditions, toolchain and timings. No speed guarantee. Routine
bounded optimisations within the stack are delegated; ask with options and a
recommendation before changing the target or making new consequential decisions.
Continue independent authorised work while any such decision is pending.

## Verification and completion

Approved seams: public HTTP with isolated SQLite files and hidden/headless browser
journeys. Verify compact coverage, deterministic 5,000 records, bidirectional
isolation despite shared IDs, reopen/server-restart persistence, selection
propagation, silent draft discard, in-flight write/reset ordering, failed-switch
retention, stale responses, identity fallback, scoped reset and old-file retention.
Check selector/guide keyboard and desktop/mobile rendering. Use compact fixtures
for routine tests and dedicated population checks; avoid reseeding 5,000 people
for every unrelated test.

Follow docs/development-workflow.md: checkpoint, baseline, first complete paths,
focused tests and typecheck during implementation, complete check at integration,
independent Standards/Spec review against the baseline, fix/recheck, then local
commit on the current branch. Update setup/configuration, seed/baseline docs,
contracts, guide, changelog and project notes in `docs/`; apply semantic versioning. Distinguish
implemented, verified and human-accepted states.

Afterwards conduct the requested retro from primary session evidence and present
prioritised environment improvements. This does not authorise global instruction,
hook or CI changes. Preserve the existing untracked glossary/HTML/SRS/ADRs and
leave them unstaged; new definitions may use a tracked glossary addendum.

## Excluded

Cross-registry sync/merge/import, arbitrary registry creation, adjustable population
controls, new visualisations/chart redesign, automated walkthroughs/onboarding,
old-database deletion, new authentication/tenancy and unrelated product changes.
No speculative future-feature infrastructure is required.
