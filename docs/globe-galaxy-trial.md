# Trying the Diaspora globe and Community galaxy

To try the built release, run `npm start` from the project root and open `http://127.0.0.1:3001`. For a fresh checkout, run `npm ci` and `npm run build` first. For development, `npm run dev` starts the API and Vite. Choose **Population demo** from Registry and open **Visualisations** in the sidebar. The Population baseline contains 5,000 synthetic people. Use the existing registry as it stands if it contains edits. The scenes read the same permitted records as the rest of AcholiWeb.

## Globe

- Start over East Africa. Drag to rotate or use the map's arrow keys. Use the **Northern Uganda** shortcut to see settlements, watercourses and administrative boundaries.
- Open **Atlas controls → Inspect residence**. Compare **Gulu City, Uganda** with **Gulu District, Uganda**. The members panel shows who has that recorded residence. A marker locates the named place or administrative area.
- Land in **Europe** and select clustered markers to separate nearby places. Under **Globe endpoints**, switch between home area and birthplace, then pick a pair. An arc connects two recorded places. The data contains no journey or travel dates.
- Use **Back** to retrace a landing, or **Reset view** to return to the globe. Map credits and geographic limits are available in the scene and the [atlas source notes](atlas-sources.md).

## Galaxy

- Select **Galaxy** in the top bar. Drag to orbit the family groups. Each eligible person has one star, including people who share several skills.
- Choose a **Highlight group**, then inspect one of its members. Follow a **Recorded family link** in the person's panel. Switch **Arrange by** to **Recorded skills** to see where that same person sits among their skill groups.
- **Find a person** searches the current eligible records. **Filters** changes that set in both scenes. **Pause motion** and the system reduced-motion preference support exploration without animated camera transitions. **More views** opens the remaining seven views.

## Human trial

At desktop and laptop size, try landing, following someone and finding your way back without reading the controls twice. In particular, judge whether the Gulu landing explains what was selected, nearby European places separate clearly, and rearranging the galaxy preserves a sense of where the selected person went. Rendering on your own GPU and your judgement of motion, geography and cultural fit are part of this trial.

## Rendering libraries

MapLibre supplies globe projection, atmosphere, clustering and camera flights. Three.js supplies the point renderer, orbit controls and projected HTML labels. Both libraries load on demand. [MapLibre globe example](https://maplibre.org/maplibre-gl-js/docs/examples/display-a-globe-with-an-atmosphere/) · [Three.js OrbitControls](https://threejs.org/docs/pages/OrbitControls.html) · [Three.js CSS2DRenderer](https://threejs.org/docs/pages/CSS2DRenderer.html)
