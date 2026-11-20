# AcholiWeb 0.4.0 — Scenario and Population registries

Implemented on 16 November 2026 from the approved registry interview and handoff.
The repository's `docs/registry-delivery-brief.md` records the accepted scope.
Application version is 0.4.0, schema remains 2, and each named registry's baseline
starts at 1.0.0. Automated verification and independent review are complete.
Human usability, visual acceptance and cultural review remain pending.

Local commit: `20709f3` on master. No push was requested or performed.

Scenario demo starts with 20 people, five member accounts and ten businesses.
Population demo contains the same recognisable core examples plus background
families, totalling 5,000 people, 1,001 accounts and 1,009 businesses. These are
fictional demonstration datasets, not demographic models. The scenario coverage
map is `E:/Projects/acholiweb/docs/scenario-guide.md`; the same guide is available
inside the app beside the registry selector.

Registry selection is server-wide and survives restarts. Any demo identity may
switch; other tabs follow and silently discard drafts, close editors and return
to Overview. Each tab retains its own acting identity if that account exists in
the destination, falling back to Henry otherwise. Submitted writes finish in
their captured source registry before a switch commits. Failed destinations
retain the current selection. Context headers, epochs and client invalidation
prevent stale requests or callbacks from crossing registries with shared IDs.

The new files live under `data/registries/`, configurable using
`REGISTRY_DATA_DIR`. The old `data/acholiweb.sqlite` or configured `DB_PATH` file
is intact, unused and unlisted. There is no import, third registry or syncing.
Administrator-confirmed reset names and restores only the active registry's
complete baseline; other registry experiments remain independent.

The complete hidden check passed in 71.921 seconds: 54 integration/tooling tests,
typecheck, build and 30 headless browser journeys. Review found a partial-upload
write-ordering gap and missing keyboard/mobile guide evidence. Both were fixed;
eight affected HTTP cases, typecheck and two affected browser journeys passed.
Both independent review axes confirmed zero remaining findings. The suite now
has 56 integration/tooling cases with passing full/focused evidence; no second
complete check is claimed. Exact final status and measurement
conditions live in `E:/Projects/acholiweb/docs/verification/registry-delivery.md`.
An isolated E-drive diagnostic sample measured first Population switch/creation
at about 337ms, full directory at 125ms and insights at 270ms. These public HTTP
observations exclude browser rendering and are not speed guarantees.
One warm headless switch through both tabs and all four rendered Population
charts took 2.07 seconds, including polling and assertions. This is a single
observation, not a promised response time.

The requested environment retrospective is
`E:/Projects/acholiweb/docs/verification/registry-retro.md`. It recommends an
explicit automatic-check gate decision, phase timing and measurement of legacy
fixture costs; no hooks, CI jobs or global instructions were installed.

The read-only runtime check found no reachable backend at port 3001. No process
was started or restarted. Use `npm run build` and `npm start` before trying the
new controls, or `npm run dev` for development. Checks did not open visible
windows or touch the user's old database.

Historical implementation notes and handoffs remain unchanged. This delivery
does not include new visualisations, adjustable generation, onboarding,
authentication or cross-registry merging.
