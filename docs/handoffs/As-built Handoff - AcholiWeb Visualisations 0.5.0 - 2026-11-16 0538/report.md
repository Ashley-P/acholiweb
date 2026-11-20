# AcholiWeb Visualisations 0.5.0 — as-built handover

**Snapshot:** 16 November 2026, 05:38 Europe/London. Local branch master at 061c0bdbdfbea32ab88a6c3380c55acc66c84478. The release begins at e6ecff36daf5fb1e45f151cf95674a75a2ec1919. The committed changes span 44 files. Six earlier untracked files remain in the project: the supplied HTML and SRS, the original glossary and ADRs 0001–0003. Their contents and user databases are excluded from this bundle.

This report covers the Visualisations release and its interactions with the existing local registry. It is based on owning code, release-time HTTP and browser journeys and the included rendered captures. AcholiWeb is a stakeholder prototype with invented records. Its demo identity selector simulates disclosure and control, with no production authentication.

## Starting and leaving the workspace

The application opens on Overview. A shared registry selector switches between independent SQLite files, Scenario with 20 seeded people and Population with 5,000. The server persists the active registry and its edits across restarts. New setups start in Scenario. An older saved Population can contain different residences until an administrator explicitly resets it. Native SQLite uses file-backed WAL, full synchronization and a single owning process. The release performs no migration and introduces no new persisted fields.

Node 24.14.1 ran the checks. React/Vite supplies the interface and Fastify serves the local endpoints and built assets. For a configured checkout, npm run dev starts the development UI on port 5173 with the backend on 3001. Alternatively npm run build followed by npm start serves the built app on port 3001. The read-only handover check found the normal backend port unreachable. All release tests ran against disposable fixture servers.

People & families and My profile retain the editing workflow. Controllers can edit permitted details, request or grant access to restricted fields, manage recorded family links and use the existing consent workflows. Requests, confirmed associations and business management remain owned by their existing modules. Visualisations opens profiles for those actions. Unsaved profile edits keep their existing discard confirmation when returning to exploration.

## Nine working views

AcholiWeb 0.5.0 adds read-only exploration to the local Scenario and Population registries. A fresh exploration opens Comparisons. Choose a sub-tab above the scene. Search matches visible names, record IDs, places and skills. The place filter matches any of residence, home area or birthplace. Shared filters intersect. Use the active chips or Clear all to widen the eligible set.

| View | What the marks mean | How to inspect |
| --- | --- | --- |
| Comparisons | Five ranked small multiples compare two named subgroups of the eligible people. Bars count distinct people per category. Business mode counts distinct linked businesses per sector and comparison group. Each group has its own denominator. | Open Comparison groups to change a name, search, place or skill. Select a bar for its contributors. Show more categories reveals lower-ranked groups. |
| World map | Country shading and marks summarise residences with recognised references. Zooming to a country separates reference places. | Click a mark or use the country/place selector. Unmapped and unavailable counts have separate member lists. |
| Diaspora globe | A locally textured WebGL sphere shows grouped residences and recorded endpoint pairs. Arcs connect home area or birthplace to residence. | Drag, use arrow keys or use rotation buttons. Select a residence or pair for exact membership. Same-place pairs remain available in the list. |
| Family explorer | Tree or radial paths label each relationship from the focus person. Siblings share at least one recorded parent. Current and past spouses have separate meanings. Repeated paths can show a labelled reference to one record. | Choose a relative to focus them. Expand a branch or show more relatives to follow a deeper path. Collapse it to return to a smaller diagram. Shared filters can exclude relatives. |
| Community network | Family edges appear initially. Choose parent/child, current spouses, past spouses, management, visible confirmed associations, recorded places and skills separately. Circles are people and diamonds are other entities. | Page through the bounded graph, select a person or membership anchor, or choose an individual recorded edge for its endpoints. |
| Constellations | Person points and category anchors describe family connectivity, residence, home area, recorded skills, visible business sector or visible birth decade. A point can belong to several groups. | Change basis, page through marks, highlight a group and inspect its eligible people. |
| Community galaxy | The same six bases place one WebGL point per eligible person in a three-dimensional arrangement. Overlapping memberships contribute jointly to position. Group highlighting exposes membership without duplicating a person. | Rotate, zoom, change arrangement, or select a point. Search can isolate any eligible record. Optional ambient motion and arrangement animation are presentation effects. |
| Connections flow | Lines join pairs of recorded endpoint labels. Their width increases with the exact number of eligible people in each pair. Unknown endpoint values are counted separately. Custom recorded text is usable here without geographic coordinates. | Select the endpoint basis and inspect a line or its labelled pair. Page through ranked pairs. |
| Relationship matrix | Both axes contain the same focused group of up to eight people. A cell compares direct family links, skills, places or visible businesses. | Select a cell for its explanation. Focusing a person keeps them in the group as you page. Unknown information and missing recorded matches have different symbols. |

## Interpretation

People may appear in multiple categories or comparison groups. Membership totals can therefore exceed the number of eligible people. Business management and visible, confirmed associations both count towards people-mode sectors. Business-mode denominators count distinct businesses linked to the group's people. A protected identity can remain an anonymous person in recorded family topology. Missing personal data contributes only to the corresponding unavailable bucket. A missing business edge only establishes that a link is unavailable in this projection.

Family-based groupings follow connected recorded family links. The display names reference an example record in each connected group. Residence, home area, skill, sector and decade arrangements use the visible records for the selected basis. Positions and proximity have no independent social, national or cultural meaning. The seed contains many small or isolated families. Endpoint pairs supply no travel route or temporal sequence.


## System ownership

- **Person disclosure.** The backend constructs the unique person list through the identity projection shared with profiles. Protected minor names become anonymous labels and their skills, birth year and places become unavailable. Permitted anonymous family topology stays reachable by stable ID. Profiles have separate contact-field rules. The visualisation endpoint omits contact fields entirely. Source: src/server/registry.ts, identity and visualisations.
- **Family and business.** Established parent and spouse rows supply family topology. Siblings follow a shared recorded parent. A visible managed business is joined to its manager’s person record. Confirmed associations pass through the existing consent visibility projection and must be active. Participants may see a hidden association that other members cannot see. An administrator receives no association override. Source: src/server/consent.ts and src/server/registry.ts.
- **Read interface.** GET /api/visualisations requires the acting account and current registry context. It returns people, relationships, visible businesses and active visible association endpoints. Its fingerprint covers the permitted projection. It lets a profile return reuse a group inspection on identical data and discard it after the permitted records change. Source: src/shared/visualisation-contracts.ts and src/server/app.ts.
- **Exploration state.** The app owns the chosen sub-tab, shared filters, selected person and per-view settings in memory. Selecting an identity discards the old scene and group, then validates selection and filters before displaying the new data. A server-wide registry switch opens Overview, discards exploration and rejects stale responses against the captured registry ID and epoch. A profile round trip reloads the data. Refresh is explicit. Source: src/client/App.tsx, src/client/api.ts and src/client/visualisations/Visualisations.tsx.
- **Rendering.** HTML, locally generated SVG and native WebGL implement the views. Map geometry and place positions are bundled. The 70 supported catalogue labels retain geographic kind. Natural Earth v5.1.2 supplies public-domain geometry and overseas place points. Eleven Uganda references are adapted from GeoNames under CC BY 4.0. Bare or ambiguous names remain unmapped. Source: docs/offline-geography.md, geography-model.ts and globe-renderer.ts under src/client/visualisations.
- **Scale and motion.** SVG graphs page person marks, the matrix pins a focus person within a group of eight, and the WebGL galaxy draws the full eligible set. Camera changes are local presentation state. Selection pauses automatic motion. A user can resume the selected galaxy explicitly. Globe and galaxy offer alternatives when WebGL is unavailable. All nine views target desktop. Comparisons, World map and Family explorer also support narrow screens. Source: arrangements.ts, Networks.tsx, Galaxy.tsx, RelationshipMatrix.tsx and FamilyMatrix.tsx under src/client/visualisations.

## Verification and independent review

The complete two-worker integration run took 77.855 s. Typecheck passed in 3.601 s, all 68 HTTP/tooling tests passed in 12.613 s, and the client build passed in 1.453 s. The browser phase took 59.898 s and passed 44 of 45 journeys. The failure was a pixel-exact camera-return assertion. A separate reproduction showed identical globe content and a difference limited to the bottom screenshot row, covering x=0–1075 at y=390. The regression now excludes the outer two pixels, checks that camera input changes the interior, and verifies that the profile return and reset restore the respective images. That journey passed independently.

After review, the checked build passed in 5.264 s, all three projection HTTP cases passed in 1.271 s and all 16 release-specific browser journeys passed in 17.469 s. Two browser regressions were added during review. The 31 existing application journeys passed in the integration run. The complete run and the later focused results refer to different revisions.

| Evidence | Local summary under `.scratch/verification/` |
| --- | --- |
| Complete integration | `2026-11-16T05-26-52.707Z-02e7ffda-df27-4f43-bccd-52b083fadace/summary.json` |
| Camera regression | `2026-11-16T05-30-10.544Z-d4e9f522-9675-489a-ba9c-9b65a52ada27/summary.json` |
| Final checked build | `2026-11-16T05-32-51.509Z-9c43e095-f093-4c43-9320-eb9c30b75f4e/summary.json` |
| Final projection HTTP | `2026-11-16T05-33-07.068Z-26ea8022-dff4-41c1-b185-bf5e71e3eceb/summary.json` |
| Final feature browser run | `2026-11-16T05-33-14.291Z-160b7bed-f3c2-4ef0-b647-6a9491d7509b/summary.json` |

The final browser screenshots and detailed timings live under `.scratch/browser-results/cf0ee61d-4a3d-47e0-bfda-f0354d0ab6e2/`. The journeys exercise all nine views. They cover authorised and anonymous data, exact overlapping memberships, person and business denominators, an inspected third generation, incomplete matrix cells, named filters, profile editing with unsaved changes, actor and registry switches, group revalidation, presentation, reduced motion and camera continuity. Both 3D views were exercised with an actual WebGL context, and independently with a disabled context. Narrow-screen checks cover the three supported views and all six desktop notices.

## Population observations

Isolated 5,000-person baseline, Henry review actor, headless Chromium 159 on Windows, two-worker verification. ANGLE used Vulkan SwiftShader (software WebGL 1.0), DPR 1 and a 1440×1000 viewport. One observation per action, including Playwright interaction overhead. Browser timings end after two animation callbacks unless otherwise described. These are local observations, without an FPS or hardware guarantee.

| Operation | Observed |
| --- | ---: |
| Fastify-injected projection, excluding network transfer | 37.8 ms |
| Response size, including 5,702 family links | 1,832,125 bytes |
| Open Comparisons and load snapshot | 417 ms |
| First globe frame, loaded snapshot, 1076×390 canvas | 365 ms |
| Globe keyboard turn including screenshot | 258 ms |
| First galaxy frame, loaded snapshot, 1124×475 canvas | 548 ms |
| Galaxy arrangement input to frame / orbit input to frame | 101 / 116 ms |
| Community network open / next 48 people | 158 / 129 ms |
| Constellations open / next 48 people | 367 / 132 ms |
| Search and inspect final record p5000 | 417 ms |

Distinct rendered-pixel hashes verified a galaxy arrangement change and orbit. The globe test checked a changed rendered image and no WebGL error. Screen captures establish the exercised states. They do not assess long-session comfort or cultural interpretation.

### Standards

Two findings concerned a stale contributor list and explicit motion resumption with an inspected person. Group inspections now invalidate with configuration changes and changed permitted projections. The galaxy obeys the explicit resumed state. Independent re-review cleared both findings.

### Spec

Four findings concerned the same stale group, flow page/group continuity through a profile, the order of percentage-ranked bars and redundant motion controls on static scenes. The flow page and compatible group now survive the detour. Ranking uses the selected measure before limiting categories. Only the two animated scenes offer pause/resume. Independent re-review cleared all four findings.

Remaining findings: Standards 0, Spec 0.


## Rendered evidence

The images below come from the final focused run. The screenshots were inspected after capture. Desktop viewport 1440 × 1000, with full-page or panel crops as indicated by the dimensions.

![Scenario, steward identity. A one-person London cohort is compared with the wider eligible group in percentage mode.](screenshots/comparisons.png)

Scenario, steward identity. A one-person London cohort is compared with the wider eligible group in percentage mode. Capture 1440 × 2098 pixels.

![Population country distribution with count markers. The marker selector also reaches groups whose labels overlap.](screenshots/population-map.png)

Population country distribution with count markers. The marker selector also reaches groups whose labels overlap. Capture 1126 × 867 pixels.

![Scenario country drilldown at a 390-pixel viewport. This test gave Henry a custom residence and retained two protected identities. The panel distinguishes one unmapped residence from two unavailable residences.](screenshots/map-narrow.png)

Scenario country drilldown at a 390-pixel viewport. This test gave Henry a custom residence and retained two protected identities. The panel distinguishes one unmapped residence from two unavailable residences. Capture 360 × 602 pixels.

![Population residence markers and aggregated recorded endpoint arcs on the WebGL globe.](screenshots/population-globe.png)

Population residence markers and aggregated recorded endpoint arcs on the WebGL globe. Capture 1076 × 391 pixels.

![Compact fixture, focused on Henry after a deeper branch was collapsed. Point captions distinguish recorded parent, child and spouse paths.](screenshots/family-radial.png)

Compact fixture, focused on Henry after a deeper branch was collapsed. Point captions distinguish recorded parent, child and spouse paths. Capture 1076 × 441 pixels.

![Population family-link network, second page of 48 person marks. More people remain reachable through selection, search and paging.](screenshots/network-population.png)

Population family-link network, second page of 48 person marks. More people remain reachable through selection, search and paging. Capture 1126 × 748 pixels.

![Scenario skill arrangement with Nursing highlighted. Selecting Henry exposes more than one recorded skill.](screenshots/constellations-scenario.png)

Scenario skill arrangement with Nursing highlighted. Selecting Henry exposes more than one recorded skill. Capture 1126 × 707 pixels.

![Population family arrangement. The view fits the selected page while retaining the full group index.](screenshots/constellations-population.png)

Population family arrangement. The view fits the selected page while retaining the full group index. Capture 1126 × 707 pixels.

![Population, 5,000 real person points in the residence arrangement after a camera rotation. Spiral arms are the renderer’s composition.](screenshots/galaxy-population.png)

Population, 5,000 real person points in the residence arrangement after a camera rotation. Spiral arms are the renderer’s composition. Capture 1126 × 702 pixels.

![Scenario recorded birthplace-to-residence pairs after the search was cleared. The list exposes exact counts and members.](screenshots/flow.png)

Scenario recorded birthplace-to-residence pairs after the search was cleared. The list exposes exact counts and members. Capture 1440 × 1455 pixels.

![Compact 8-by-8 focused group. The selected cell explains a recorded direct link involving an anonymous person.](screenshots/relationship-matrix.png)

Compact 8-by-8 focused group. The selected cell explains a recorded direct link involving an anonymous person. Capture 1126 × 709 pixels.

## What You Need to Know Before Designing AcholiWeb Further

A stakeholder can start in Comparisons, change the people being compared, inspect a group, follow a person into their existing profile and return to their exploration. The nine views are alternative readings of the active registry. Only recorded and permitted values contribute to positions, counts, cells and group membership. Search and focus reach every eligible person even where the current drawing is intentionally bounded. Returning from an edit refreshes the projection. A changed projection dismisses the previous group inspection; compatible filters and camera settings can survive.

The compact fixture demonstrates privacy and consent edge cases. The Population fixture demonstrates scale and has sparse, disconnected families by design. Neither fixture supports demographic conclusions. The map has generalized country geometry and a finite place catalogue. Endpoint connections give no route or chronology. The 3D layouts and their motion communicate presentation choices. A nearby star gives no independent evidence about a person's relationships. Exports, persistent layouts, historical playback and mobile versions of the six desktop-only views were deferred or outside scope.

Review clearance and exercised browser behavior are recorded. Human reviewers still need to try named tasks: locate and distinguish a protected relative, interpret overlapping skill groups, read a dense part of the map, compare two differently sized cohorts and rotate the Population galaxy on the intended hardware. Assess label legibility, cultural interpretation and motion comfort directly. No human acceptance or accessibility certification has been claimed.

## Bundled evidence

- [network-performance.json](<evidence/network-performance.json>)
