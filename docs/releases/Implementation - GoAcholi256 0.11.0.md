# GoAcholi256 0.11.0 — Overview and editorial pages

29 November 2026. Delivery started at `22993a0a631cbe05e0d02d4cb6b11bbf14857e6c` on `master`. The implementation commit is `234a7ce71c96ca48afd1ae6b2e588700f421089d`.

- **Overview** uses the approved sidebar layout with a blue hero, live registry totals, and separate Registry tools and Discover Acholiland sections. Existing insights, review scenarios, training indicators and tools remain available.
- **Appearance** follows the system theme on first use and remembers an explicit light or dark choice. The shared shell and controls use the v5.0 palette. Visualisation canvases retain their map, paper and night-scene treatments.
- **Discover Acholiland** includes the census rationale, Acholi history and timeline, cultural traditions and the 124-entry filterable directory. The footer's **About this demo** page describes the training registries and current sharing controls.
- **Visualisations** also includes the unreleased Community network person labels, Connections Flow country grouping and Constellations legend and clear-groups action from the previous checkout.

## Sources and publication

The supplied `Acholiland_Development_Resources_v5.0.html` is the origin of the editorial material, palette and assets. Its SHA-256 is `fe7b335ae588f6815e0558a40ea0aa6ecd4fb8e4febb9e3396ea2b693b063f74`. The elephant PNG has SHA-256 `4d721f543301ce44ceac93af85200a8cb81a563de1b9dab61a799cada545dd26`.

The imported articles include the diagrams, ceremony images, captions, references and limitations from that source. The directory preserves 55 entries with owner-only sources and two entries with both owner-supplied and published sources. These editorial pages are independent of the synthetic registries. Local cultural review and ceremony image permissions remain pending before publication. The production privacy notice belongs to the hosted beta. [Roadmap](../Roadmap.md)

## Verification

The typecheck, 70 Vitest tests and production build passed. The default two-worker browser run passed 55 of 62 journeys. Six timing-sensitive journeys passed on a serial retry, and the remaining failure was an Add person locator tied to the old layout. The final serial run with the corrected locator passed 61 of 62. The Population atlas journey reached the default 30-second test limit in the full run and then passed in isolation with a 60-second limit and the same assertions. All checks used disposable registries.

Headless inspection covered desktop light and dark Overview, mobile dark Overview, the add-person dialog, Comparisons controls, and mobile culture and directory pages. The Overview fit 320, 390 and 760 pixel widths without horizontal overflow. A direct mobile timeline link reached and focused its heading. Sampled foreground and background pairs in both modes measured at least 5.18:1. Human visual and cultural acceptance remains pending.
