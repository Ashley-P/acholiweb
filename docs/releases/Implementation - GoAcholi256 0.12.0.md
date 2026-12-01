# GoAcholi256 0.12.0 — visitor demo

1 December 2026. The previous implementation was `234a7ce`. Work began on `master` at `3861339`. The delivery commit is `fa573fe3b772b0b241ca4ac8ab8aba992e4e06a7`. The approved minor release introduces private visitor storage, onboarding and phone exploration. [Design handoff](<../Archive/Design Briefs/Design Handoff - GoAcholi256 0.12.0 visitor demo.md>)

## What a visitor can do

Open the site as Henry Otim, start the welcome tour, find Henry in Community Network and choose a relative to see their connection in Family Explorer. The tour supports leaving and replaying. The person inspector and profile explain the path from Henry even after the tree is re-centred. Dark and light themes share the selected-person and branch highlights. The phone menu exposes the same registry sections, editorial pages and support actions.

Each browser can open Scenario, Population and Extended family, edit Henry’s records, manage his businesses, use subscriber features, send requests to another controller and decide an incoming request. Confirming **Start over** restores the active private dataset. The cookie identifies a visitor, and the server enforces seven-day inactivity expiry. [Storage and API](../implementation-contract.md) · [Private and operator baselines](../seed-baseline.md)

## Acceptance evidence

| Area | Exercised outcome |
| --- | --- |
| Visitors and persistence | Independent Chromium contexts both opened as Henry. One edited a Population business, sent a Scenario request, approved Esther’s incoming request, refreshed, reset Scenario and revisited Population. The business edit survived. The other context retained its selected dataset, pending request and subscription change. |
| Storage boundaries | Isolated HTTP tests exercised lazy creation, restart persistence, selection during a submitted write, reset conflicts, stale editor submissions and expiry during a write. An actor header could not switch public identity. Account creation was refused. The public fixtures rebuilt from the synthetic seed. |
| Expiry | A real idle browser continued polling under an injected server clock. Seven days expired its edits. Another visitor’s foreground activity extended that visitor’s progress. Fresh tabs in one browser acquired one visitor and converged on the selected dataset. |
| Kinship | The checks covered David Ogena as Henry’s parent, the seven parent links to founder Alex Oceng, an anonymous minor and a disconnected person. Re-centring and collapsed branches kept the explanation anchored to Henry. |
| Exploration | A 390 × 844 touch viewport exercised Start, Find yourself, selecting a parent, reading the connection, re-centring, profile return, replay and leave. A 1366 × 900 desktop viewport exercised keyboard selection in the dark theme and inspected a 17-record branch with its details open. All seven companion scenes opened, supported a representative control and fit the phone’s document width. |
| Public shell | Headless checks exercised the welcome choice, charts, light and dark themes, menu and counter placement. A disposable server supplied `demo-feedback@example.test` to verify the addressed mailto draft, subject and encoded body. The ordinary dialog showed the pending state. |

## Verification runs

The final `npm run verify -- check` completed in 2 minutes 46 seconds. Typecheck, all 81 Vitest checks, the production client build and all 70 headless browser journeys passed. The initial integrated run passed 69 of 70 journeys. Its failing chart test used a synthetic scroll gesture that did not reliably move the intended list. The final check used a measured touch drag on each list and the outer page, followed by a tap on each list’s last row.

A separate export of the staged release excluded the three pre-existing demonstration-notice edits. All seven shell and visualisation journeys passed there as well. Both builds used unique disposable loopback servers. The normal handover address on port 3001 had no listener.

Local evidence is retained under `.scratch/`:

- Integrated phases and full log: `verification/2026-12-01T03-13-22.343Z-8332b63d-2db0-4d6c-b365-e5703638a13a/`
- Staged-release shell and scene checks: `v012-stage/.scratch/verification/2026-12-01T03-16-14.226Z-e548a785-d53a-494b-97ba-b403838d7167/`
- Inspected phone and desktop scenes: `browser-results/f7b98d99-7d26-4861-8a3d-9274d64651f8/`

Three hosted sub-agents implemented storage, the persona and kinship projection, and the visualisation journey. The coordinating agent integrated the shell and verified the release. Independent review led to reset epoch invalidation, a cookie lifetime independent of retention, and recovery when input coincides with an idle poll. The agents inherited the session settings. Effective worker model, reasoning effort and per-change usage were unavailable.

## Operator preservation

SHA-256 matched the pre-delivery manifest for the legacy database, operator Scenario, operator Extended family and selection file. The running operator process initially held Population exclusively. Once the lock was released, its SHA-256 matched the existing project preservation manifest (`43221f8ca09eb93f85ca782f008d34a57e951a507e3d64eca88c51fe4305dcb5`). Disposable operator fixtures also retained their saved Population edits across public writes, reset and expiry.

## Data and follow-up

The private baselines are Scenario 1.1.0, Population 1.2.0 and Extended family 1.1.0. The original internal baselines and registry schema remain unchanged. The private seed’s Roger Owor → Ruth Ageno parent link connects Henry to the existing extended family. His two request examples have different controllers. The illustrative sidebar count is fixed at 12,864. Hosting analytics can replace it in a later delivery. The owner’s inbox is pending.

Headless images and interactions establish viewport behaviour under Chromium. Physical-phone interaction, OS mail-client handling and the owner’s visual and cultural acceptance remain for human review. The app retains the local loopback configuration. No hosting, tag or publication was part of this delivery.
