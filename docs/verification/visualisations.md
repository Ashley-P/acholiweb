# Visualisations release verification

16 November 2026, Europe/London. Version 0.5.0, master, starting commit e6ecff36daf5fb1e45f151cf95674a75a2ec1919. Schema 2 and both reset baselines are unchanged. The six pre-existing untracked reference and domain files were excluded from the change.

## Integration and focused evidence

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

## Standards

Two findings concerned a stale contributor list and explicit motion resumption with an inspected person. Group inspections now invalidate with configuration changes and changed permitted projections. The galaxy obeys the explicit resumed state. Independent re-review cleared both findings.

## Spec

Four findings concerned the same stale group, flow page/group continuity through a profile, the order of percentage-ranked bars and redundant motion controls on static scenes. The flow page and compatible group now survive the detour. Ranking uses the selected measure before limiting categories. Only the two animated scenes offer pause/resume. Independent re-review cleared all four findings.

Remaining findings: Standards 0, Spec 0.

## Human acceptance and operation

Stakeholder review remains open for visual distinction, legibility, meaningful grouping, camera and motion comfort, cultural interpretation, and responsiveness on the intended hardware. Keyboard and responsive checks establish specific paths, without accessibility certification. For a local launch use `npm run dev` or serve the built application with `npm start`. A post-verification read-only check found the normal backend port 3001 unreachable. No user database reset or running application restart was performed.
