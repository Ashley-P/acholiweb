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
