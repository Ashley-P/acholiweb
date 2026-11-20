# AcholiWeb 0.6.0 · Globe and galaxy trial

Assessed on 16 November 2026, Europe/London. Git branch `master`, release commit `a5aae01d2a05e7b2246c827215baf4f87574d3b8`. The release compares against `256059a`. Other documentation and reference-material changes in the working tree were outside the commit.

## Try the two scenes

The built app starts with `npm start` at `http://127.0.0.1:3001`. From a clean checkout, use Node 24.14 or later in the 24.x line, `npm ci`, then `npm run build`. Choose **Population demo → Visualisations**. A fresh exploration opens the globe. The left rail stays visible; the globe or galaxy fills the area below one slim toolbar. Find a person opens a permitted record while Filters changes eligibility. The inspector takes a column when opened; the camera resizes. More views leads to the seven earlier analytical views.

## What the scenes show

**Globe.** MapLibre GL JS renders locally packaged NASA Blue Marble imagery, Natural Earth vectors, regional waterways, Uganda administrative areas and settlement labels. The camera flies between a planetary view and regional landings. Clusters resolve to recorded reference places. Gulu City and Gulu District have separately sourced boundaries and membership. Atlas controls lets a reviewer inspect a residence or a home-area/birthplace-to-residence pair, including records with unresolved endpoints. Drawn arcs summarise the most frequent pairs plus a selected pair. The data supplies no itinerary. Exact group membership and camera travel use different information. The actor's permitted projection determines who can appear; the basemap supplies public geographic context.

![Globe on the Population](screenshots/wide-globe-overview.png)

![Gulu City landing on laptop](screenshots/laptop-globe-landing.png)

**Galaxy.** Three.js renders one star per eligible record using a shared geometry buffer, with orbit controls, projected labels and atmospheric sprites. Arrange by family links, residence, home area, skills, visible business sector or birth decade. One person may have several memberships but has one position. Highlight a group for its members, inspect a person, follow a recorded relative, or explore a skill with that person still selected. Camera history, explicit pause, system reduced motion and reset support retracing an exploration. Unlinked people share a display area. Distance and brightness describe the layout.

![Galaxy on the Population](screenshots/wide-galaxy-overview.png)

![Galaxy skill group on laptop](screenshots/laptop-galaxy-landing.png)

Watch the full camera transitions in [wide globe](motion/wide-globe.webm), [wide galaxy](motion/wide-galaxy.webm), [laptop globe](motion/laptop-globe.webm) and [laptop galaxy](motion/laptop-galaxy.webm).

## State, permissions and failure modes

`Visualisations.tsx` derives eligible people and inspection from the existing actor-scoped snapshot. The server owns masking, recorded relationships and visible business associations. The scene UI introduces no registry mutations. Profile detours reload permitted data. A registry switch discards exploration state. The scene modules initialise independently and load their rendering libraries on demand. Geographic assets are served from the local app origin. The globe offers the World map if WebGL is unavailable; the galaxy offers Community network. On narrow screens, Comparisons, World map and Family explorer remain available. Geographic imagery is dated and generalised; settlement labels provide orientation and do not imply household locations.

Principal owners are `SceneWorkspace.tsx` (toolbar and inspector), `Atlas.tsx` and `atlas-style.ts` (cartography and navigation), `StarAtlas.tsx`, `star-layout.ts` and `star-field.ts` (galaxy state, geometry and rendering), all under `src/client/visualisations/`. Dataset provenance is reproduced in `evidence/atlas-sources.md`.

## Verification and cost

The complete integration check passed 69 HTTP/tooling tests across 12 files, TypeScript, the production build and 47 headless browser journeys. It took 400.1 seconds including 38.7 seconds for HTTP/tooling tests, 114.2 seconds for the production build and 242.0 seconds for browser checks. A concurrent capture influenced wall time. Both standard test runners retained their two-worker limit. Review against the fixed baseline found issues with globe Back, endpoint inspections, skill selection, keyboard dismissal and measurement readiness. Focused follow-ups covered the corrections. Three globe regressions, one galaxy and keyboard journey, the final production build and the commit hook's typecheck passed. Both independent reviewers confirmed closure by source review.

Four separate captures used the synthetic Population, default reviewer, WebGL2 and Chromium SwiftShader on Windows. Captures include the entire viewport at 2556 × 1276 and 1366 × 768. The recorded motion clips demonstrate regional travel or a skill-group landing. Screenshots show the visible states. The full browser suite used private registries and its own built client. Geographic coverage for the test actor was 4,500 mapped out of 5,000 eligible; unavailable residence fields stay out of mapped totals.

| Viewport | Scene | Canvas (CSS pixels) | First WebGL draw submitted | Populated scene observed + two frames |
| --- | --- | --- | ---: | ---: |
| Wide | Globe | 2314 × 1224 | 674 ms | 3340 ms |
| Wide | Galaxy | 2314 × 1224 | 1301 ms | 1732 ms |
| Laptop | Globe | 1124 × 716 | 755 ms | 2523 ms |
| Laptop | Galaxy | 1124 × 716 | 2623 ms | 2834 ms |

The scene timings are single observations. Absolute results depend on the GPU, browser, viewport and concurrent load. A separate 1198 × 948 canvas check took 203 ms from rearrangement input to two browser frames, 340 ms for orbit input and 719 ms to find and inspect p5000. It verified 5,000 points after selection. Camera and arrangement animations have their own duration. This evidence does not measure hardware-GPU frame pacing.

## Workflow retrospective

The complete gate and independent review served different purposes. A passing rendered-image test did not reveal that Back restored only a camera, or that clicking a skill could lose the selected person. Preserve those journeys as focused regressions. Record motion and take performance measurements after the full suite has released its workers. Software rendering and video encoding compete with compilation and make timings harder to interpret. Use compact Scenario exercises for navigation, reserving 5,000-person Population runs for genuine scale and final visual review.

## What You Need to Know Before Designing AcholiWeb Further

Try both scenes in motion before extending this design to another view. Compare the Gulu City and District landings, resolve nearby European places, then follow a relative and change the galaxy arrangement while keeping a person selected. Human acceptance of regional fidelity, camera comfort, visual hierarchy, labels, cultural interpretation and responsiveness on the intended laptop remains open. The other seven views remain accessible for comparison. The next design decision belongs to the human trial.
