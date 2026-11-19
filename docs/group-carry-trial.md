# Group carrying and Community network trial

AcholiWeb 0.8.0. The delivery started from 0.7.0 at `47d77882328a028194259ca4f58bfcdc60579f6c` on `master`. [Operating and interpretation guide](visualisations.md).

## Try it with Population

1. Start the built app and choose **Population demo** in the registry control. Use the existing saved registry. The isolated trial used the versioned 5,000-person Population 1.1.0 fixture.
2. Open **Visualisations → More views → Connections flow**. Choose an entry under **Inspect pair**. Open **Explore these people in…**, choose **Community network**, then **Highlight these people**.
3. Confirm that the network still shows the full eligible population. Cyan dots identify the ribbon contributors. Open the active group control to see exact records or send them to another view. Try **Show only these people**, then **Clear group** to widen the scene. For a larger subset, try a Group A bar under **Comparisons → Recorded skills**.
4. In Community network, find `p001`, follow a parent or child in the inspector, then choose **Return to overview**. Repeat with the inspector open and closed. Try **Pause motion** during travel and compare with motion enabled.

Human acceptance is pending for island legibility, orientation while following links, the recognition of highlighted groups across views, the amount of flourish and comfort on the intended hardware.

## Layout and dependency decision

The existing Canvas 2D scene has a DOM finder, connection chooser, layer controls and record inspector. The new layout packs bounded family envelopes and uses a separate field of individual dots for people with no visible family links. Small components get bounded local relaxation. Larger components use their deterministic traversal order. Selection and camera travel use the same anchors, and switching layers does not repack the scene. Population changes can repack it.

Sigma's interaction example demonstrates hiding or deemphasising unrelated marks and animating a camera to a target. Sigma is MIT-licensed and distributes a WebGL renderer built on Graphology. Bundled packages could run offline. Adopting both packages would add client payload and a second graph representation. Adoption would also require preserving the DOM keyboard path and testing WebGL availability separately. The existing rendering path can serve the approved trial and avoids this integration. No Sigma code or assets were bundled, so no software notice is required for the reference. [Sigma interaction example](https://www.sigmajs.org/get-started/add-interactivity/) · [Sigma repository and licence](https://github.com/jacomyal/sigma.js).

D3-force uses deterministic force inputs. Its ISC-licensed package can be bundled for offline CPU layout but would introduce dependencies and layout iterations. Stable packing and the bounded local relaxation already in the app cover the separate island and label requirements. Neither library would supply the app's keyboard record navigation. No library code was reused. [D3-force simulation](https://d3js.org/d3-force/simulation) · [D3-force package and licence](https://github.com/d3/d3-force).

## Reproduce the isolated capture

Run `npm run build`, then `node --import tsx scripts/capture-group-carry.ts`. The script starts an isolated server, checks the full population and both group modes at the two requested viewport sizes, then writes screenshots, a camera recording and timing JSON under `.scratch/scene-captures/group-carry-*`. Pass `laptop` or `wide` for a single viewport.

## Population observations

On 19 November 2026, the revised production build showed all 5,000 eligible records before selection, comprising 500 recorded family islands and 500 people without visible family links. The **Group A · Tailoring** bar carried 614 contributors. Highlight mode kept all 5,000 marks, and Show only drew 614 within the same workspace. In the latter, 182 people formed 91 islands and the other 432 had no family link within the subset. Clearing the group restored the 5,000-person overview.

| Observable action | 1366 × 768 | 2556 × 1276 |
| --- | ---: | ---: |
| Open Community network and draw all marks | 2,562 ms | 1,871 ms |
| Choose `p001` from finder results and settle | 1,005 ms | 1,002 ms |
| Follow the first visible parent/child link and settle | 856 ms | 835 ms |
| Return to overview with inspector open and settle | 841 ms | 838 ms |
| Open the carry controls and highlight 614 people | 206 ms | 289 ms |
| Switch the same 614 people to Show only | 154 ms | 131 ms |

Each measurement is one headless Chromium 159.0.8154.6 observation, at DPR 1 on Windows with Node 24.14.1, an Intel i7-12700K and 64 GiB RAM. Playwright action and scheduling time, camera animation where applicable, and two frames after the expected state are included. The permitted projection was loaded before opening the network. Timing was collected without recording. The recording repeats the travel separately with deliberate holds. These timings describe interaction latency on this machine.

Reviewed the full-window stills with the inspector closed and open. The initial 1,000-member capture exposed crowded standalone dots at 1366 × 768. The revised layout spread them into a separate dot field. Reviewing the first recording showed that zoom could temporarily lose the person being approached. The revised camera eased the target's screen offset while zooming and kept `p001` visible through all 53 sampled travel frames on the laptop viewport and 50 on the wide viewport. The final 6.875-second VP9 recording decoded 165 frames. Its sampled visual states show the overview, approach, followed connection and return with the inspector open.

The final stills showed the selected record, colour-coded visible edges, neighbour labels and reachable controls at both sizes. The script observed zero page overflow, browser errors or outbound requests. Overview marks are compact at Population scale. The finder and zoom provide individual names. Capture and timing files are in `.scratch/scene-captures/group-carry-z6pkOR` for this checkout.

## Verification and review

- The release gate passed typecheck, 69 HTTP and unit tests, the production build and all 53 headless browser journeys with two workers. After the final path adjustment, the production rebuild, nine focused browser journeys and both dedicated Population captures passed. Routine journeys cover exact ribbon membership across nine views, mode persistence, filters, clearing, profile return, identity and registry changes, real cross-tab edits, narrow keyboard use and reduced motion. [Complete gate](../.scratch/verification/2026-11-19T21-25-51.762Z-bcef11a6-a165-4c45-8e8c-f8575753e6a0/summary.json) · [Focused follow-up](../.scratch/verification/2026-11-19T21-29-19.810Z-9de5095b-c06b-4284-bb2c-95f64f1152bb/summary.json).
- Initial browser setup required isolated loopback access after `EACCES`. Early journey failures exposed test selectors and fixture assumptions. The first release gate caught an HTTP assertion that still expected 0.7.0. A subsequent full run reproduced a family geometry failure. The same failure occurred on the untouched 0.7.0 baseline because the initial measurement preceded Playwright's scroll. The focused check and complete gate passed after measuring the actionable position with the same 4px tolerance. An intermediate capture sampler failed because its transpiler helper was unavailable in the page. The final browser-side sampler and both captures passed.
- Independent Standards review caught the inspector's business count, narrow keyboard focus and inconsistent Galaxy layout input. Spec review additionally identified same-registry revalidation, partial availability, mid-flight pause and the full network drawing area. Follow-up fixes kept the business total visible, restored focus to the destination heading, reused the eligible layout data, refreshed other tabs after saves, explained partial availability, preserved camera position on pause and gave the canvas the whole scene bay.

## Proposals awaiting decisions

- Find a recorded connection path between two people.
- Provide recoverable exploration history.
- Add named bookmarks.
- Evaluate additional motion treatments for the other visualisations.
