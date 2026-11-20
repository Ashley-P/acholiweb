# Seven-view Population trial

From the project root, run `npm start` and open `http://127.0.0.1:3001`. For a fresh checkout use Node 24.14 or later in the 24.x line, run `npm ci` and `npm run build` first. Choose **Population demo → Visualisations → More views**. The menu shows the active view name after you switch. Find a person opens a permitted record. Filters narrows the cohort. Use the registry as it stands if it contains edits.

| View | Try this |
| --- | --- |
| Comparisons | Open **Recorded skills** from the previews, change percentages to counts and select a coloured bar. Check its denominator and the people in the side panel. |
| World map | Open **Northern Uganda**. Alternate between Gulu City and Gulu District. Find their boundaries in the inset and locate the region on the world map. |
| Family explorer | Expand a parent's branch, then inspect another relative. Trace the highlighted path from the starting person. **Centre on this person** starts a new tree. |
| Community network | Start with the unfiltered overview, find a person and watch the camera move from the crowd to their neighbours. Follow a recorded link and toggle a business layer. |
| Constellations | Choose **Recorded skills** and select two groups. Trace both lines to a shared star, then try **Only shared members** and a third group. |
| Connections flow | Select London on the residence side, trace a connected origin and inspect one ribbon. Its member count is the number of people with both recorded endpoints. |
| Relationship matrix | Pin two people, change the cell meaning twice and compare the explanations. Use **Group similar rows** to rearrange the same people around your selected pair. |

These displays use synthetic registry data and the current viewer's permissions. Geographic outlines locate recorded areas; ribbon endpoints do not establish a journey. In the network a point represents a person even when the current viewer has no recorded links for them.

The human trial covers orientation during network travel and family expansion, readability at laptop size, visibility of shared memberships, and which transitions merit further flourish. The globe and galaxy remain available from the same top bar.

## Population measurements

In the dedicated 1366 × 768 headless Chromium run, opening Community network drew all 5,000 people in 1.70 seconds. Finding record p5000, inspecting it and starting camera travel took 0.60 seconds. Constellations drew its 5,000 stars in 0.46 seconds. These single observations used an already loaded, unfiltered synthetic Population on the local machine. For a fresh measurement and recordings of every view at laptop and ultrawide sizes, run `node --import tsx scripts/capture-seven-views.ts` after the production build. The command prints its output directory.

If an earlier release is running, stop its server in its own terminal and restart with `npm start`. `npm run check:runtime` verifies the serving version. Ordinary restart preserves the selected registry and its edits.


## Release and evidence

AcholiWeb 0.7.0 on master, commit `47d77882328a028194259ca4f58bfcdc60579f6c`. Starting commit `a5aae01`. This release upgrades the seven analytical views, reuses the existing permitted snapshot and bundles its geographic references locally. The 2D network uses a Canvas drawing surface; the map, family, constellation and ribbon views use local SVG/DOM geometry. The existing server and database schemas are preserved.

![Opening and selected states at laptop size](screenshots/contact-sheet.jpg)

Each motion link plays a real, full-window headless Chromium capture using the local synthetic Population and default reviewer. All seven canvases or scene workspaces occupied the available desktop bounds. Some selections open a side inspector. A plotted place or family edge represents only what is recorded and permitted.

| View | Laptop 1366 × 768 | Wide 2556 × 1276 | Captures |
| --- | ---: | ---: | --- |
| Comparisons | 812 ms | 819 ms | [Motion](motion/laptop-comparisons.webm) · [Wide overview](screenshots/wide-comparisons-overview.png) · [Wide selection](screenshots/wide-comparisons-detail.png) |
| World map | 4901 ms | 2064 ms | [Motion](motion/laptop-world-map.webm) · [Wide overview](screenshots/wide-world-map-overview.png) · [Wide selection](screenshots/wide-world-map-detail.png) |
| Family explorer | 1250 ms | 1252 ms | [Motion](motion/laptop-family-explorer.webm) · [Wide overview](screenshots/wide-family-explorer-overview.png) · [Wide selection](screenshots/wide-family-explorer-detail.png) |
| Community network | 1187 ms | 2161 ms | [Motion](motion/laptop-community-network.webm) · [Wide overview](screenshots/wide-community-network-overview.png) · [Wide selection](screenshots/wide-community-network-detail.png) |
| Constellations | 1050 ms | 1884 ms | [Motion](motion/laptop-constellations.webm) · [Wide overview](screenshots/wide-constellations-overview.png) · [Wide selection](screenshots/wide-constellations-detail.png) |
| Connections flow | 643 ms | 1423 ms | [Motion](motion/laptop-connections-flow.webm) · [Wide overview](screenshots/wide-connections-flow-overview.png) · [Wide selection](screenshots/wide-connections-flow-detail.png) |
| Relationship matrix | 837 ms | 1994 ms | [Motion](motion/laptop-relationship-matrix.webm) · [Wide overview](screenshots/wide-relationship-matrix-overview.png) · [Wide selection](screenshots/wide-relationship-matrix-detail.png) |

Timings run from activating a view in the menu until its populated content was observed and two animation frames elapsed. The permitted snapshot was already loaded, with 5,000 eligible records. These are single observations under headless automation, including locator and scheduling overhead. They do not measure sustained frame rate. The per-view evidence files include dimensions, observed journey times and browser errors. Recorded journeys include deliberate holds so viewers can follow the transitions.

## Verification and review

Typecheck, 69 HTTP/unit tests and the production build passed. The complete browser run passed 45 of 50 journeys. The five failures all passed in focused follow-ups, along with the new keyboard, branch collapse, reset and unavailable-skills checks. The final production build and commit-time typecheck passed. A read-only health probe found 0.6.0 serving the usual port; restart that server for the live 0.7.0 trial.

The complete integration gate took 379.5 seconds. Routine behavior used compact Scenario fixtures and isolated databases. The release review compared with `a5aae01`. Laptop images exposed a ribbon that left one selected endpoint off screen; fitting all bands vertically and prioritising both labels addressed it. The constellation arrangement also received a second pass for label distribution. Actual comfort, pacing, clarity of the geography and the desired degree of flourish remain for the human trial on the intended hardware.

To reproduce the captures, build the client, then run `node --import tsx scripts/capture-seven-views.ts`. The script starts its own isolated registry server and closes it when finished.

## Workflow retrospective

The first Population captures uncovered two legibility problems that compact count assertions missed. Viewing the flow with its inspector open exposed the off-screen end of a ribbon. Comparing the star chart before and after group selection exposed crowded group labels. Reviewing those two captures early made it possible to repeat just the changed scenes.

The two-worker integration browser phase consumed 327 seconds. A one-worker follow-up covering 18 affected journeys took 155 seconds including its build. Seventeen passed. The remaining two-tab identity journey was waiting for a populated profile and passed alone in 15 seconds including setup. The exact cause of the timeouts under load is unconfirmed. Keep the existing bounded setup. For future scene releases, run a single affected journey first when diagnosing timeouts and keep screen recording separate from the scale suite.

Source owners for future investigation are `SceneWorkspace.tsx` and `Visualisations.tsx` for desktop stage and state, `Geography.tsx` and `RegionalInset.tsx` for the map, `FamilyMatrix.tsx` for family navigation, `Networks.tsx` and `NetworkCanvas.tsx` for the 2D network, and `Constellations.tsx`, `AnalyticalView.tsx`, `ConnectionsFlow.tsx` and `RelationshipMatrix.tsx` for their respective scenes. These files live under `src/client/visualisations/`.
