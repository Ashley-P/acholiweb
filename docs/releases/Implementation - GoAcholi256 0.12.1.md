# GoAcholi256 0.12.1 Family Explorer polish

1 December 2026. The initial local delivery commit is `ce01d7a1618ce4d2f0a01cc4cdad23b67e5395f4` on `master`. The previous delivery was `fa573fe` (0.12.0). This work started at `dcaab86`, which integrated the site-wide demonstration notice. The approved patch includes that notice and the [Family Explorer polish handoff](<../Archive/Design Briefs/Design Handoff - GoAcholi256 0.12.1 Family Explorer polish.md>).

## What changed

- Generations and Radial support primary-button mouse panning from the diagram background or a person card. Movement of at least five CSS pixels starts a pan. A stationary click keeps the existing action, and the branch controls remain independently clickable.
- Generations displays recorded links between immediate relatives already shown on the diagram. Alex appears once with separate arrows from Henry and Peter, including when both branches are open. Solid purple lines indicate current spouses and dashed purple lines indicate past spouses. Deeper branches can show dashed **Repeat** cards with the same permitted name and record ID.
- A site-wide notice identifies the demonstration and its illustrative member data. **What’s New**, the displayed version and application metadata include 0.12.1.

[Family Explorer controls and diagram key](../visualisations.md#family-explorer-controls)

## Verification

Browser journeys ran in headless Chromium on disposable loopback registries.

| Area | Exercised evidence |
| --- | --- |
| Desktop gestures | In each arrangement, actual mouse presses, moves and releases panned diagonally from the background and from David Ogena’s card. Releasing outside the diagram ended the drag, kept the measured viewport offset and left Henry selected and David’s branch closed. A subsequent card click selected David and opened the branch. The branch control then closed the branch while David remained selected. |
| Scenario | With Peter’s and Alex’s branches open, one card per person and two parent lines into Alex were asserted. Light and dark captures show Henry’s parents with their own arrows, Rose and Anna with solid spouse lines, and Peter with a dashed spouse line. |
| Extended family | The keyboard tour reached Alex Oceng and opened Henry Olum’s branch. The captures show the 17-card branch, including repeated siblings and the selected parent line, with **How you’re related** open in both themes. Closing and reopening the branch kept the acted-on card anchored. Zoom and Fit tree changed the visible scale. Re-centring and the trip through the profile kept the explanation relative to Henry Otim. The private minor kept the permitted anonymous label. |
| Phone | A 390 × 844 touch viewport followed the tour from **Find yourself** to David Ogena. Native touch input scrolled the tree, and taps exercised re-centring, opening the profile and returning to Family Explorer. The selected person and the path from Henry survived the return. |

The integrated `npm run verify -- check` passed in 2 minutes 56 seconds. Typecheck, all 81 Vitest checks, the production client build and all 73 Playwright journeys passed. The earlier focused suite verified both desktop gestures, Scenario and Extended family, and the release display. Its phone test sent a fling followed immediately by a tap. A paced native swipe with a short hold before lifting passed in the focused rerun and in the integrated check.

Local evidence under `.scratch/`:

- Integrated log and phase timings, `verification/2026-12-01T03-41-34.251Z-d5d4d5de-60cd-4b53-a895-750645d2a6be/`
- Focused phone rerun, `verification/2026-12-01T03-40-29.053Z-a53bee0d-8bb3-441a-8e60-6172d8986dd1/`
- Final Scenario light and dark, Extended family light and dark at reading zoom, the Extended family fit overview, and the phone tour and return, `browser-results/bc24ec78-b757-477a-923c-e758c3e735bb/`

SHA-256 matched before and after the complete check for the legacy database, the three operator registries and the registry selection file. The health endpoint at port 3001 reported 0.12.0. A backend restart loads 0.12.1.

## Visual judgment and owner acceptance

In the inspected Scenario captures, Alex Otyeno’s parents are **Henry Otim and Peter Ojok**, and Henry’s current spouses are **Rose Auma and Anna Lamaro**. Peter is shown as a past spouse. Ruth’s arrow goes to Henry. In the larger branch, the selected line is visible among the dotted sibling links. Fit tree shows the whole branch at a reduced scale, and zoom or pan brings individual cards into reading view.

This judgment comes from rendered Chromium captures. Owner visual acceptance and hands-on mouse, keyboard and physical-phone testing remain open.

## Wheel and pinch zoom follow-up

The local follow-up commit is `650fabef40e6755397544ea9dc221ae44e9503a0` on `master`.

Scroll up or down over either Family Explorer arrangement to zoom at the mouse pointer. On a phone, pinch with two fingers to zoom and swipe with one finger to pan. The controls and What’s New entry describe both gestures.

Three focused headless Chromium journeys verified pointer-anchored wheel zoom in both arrangements, two-finger zoom in and out on the 390 × 844 touch viewport, native one-finger panning, and subsequent selection and profile navigation. In the complete check, typecheck, the production client build and all 81 Vitest checks passed. Playwright passed 72 of 73 journeys. The remaining carried-group journey timed out waiting for Diaspora globe readiness and passed in a one-worker rerun. Physical-phone testing remains open.

- Integrated check, `.scratch/verification/2026-12-01T03-50-56.485Z-df3ecf74-333a-4442-b6d7-6d6973e7b23d/`
- Isolated globe rerun, `.scratch/verification/2026-12-01T03-54-18.736Z-5c55c816-6870-450d-9174-d19cb4a3a949/`
