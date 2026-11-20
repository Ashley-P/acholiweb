# Design Handoff — AcholiWeb’s seven remaining visualisations

**Approved scope · 16 November 2026 · Delivery mode**

Codex, upgrade Comparisons, World map, Family explorer, Community network, Constellations, Connections flow and Relationship matrix as one coordinated release. Give each the same usable screen area as the Diaspora globe and Community galaxy. Someone opening any view should see the subject immediately and be able to start exploring directly on the chart, map or graph.

## Starting point

Work in the existing AcholiWeb repository at `E:/Projects/acholiweb`. Version 0.6.0 introduced the immersive globe and galaxy in commit `a5aae01`. Inspect the actual starting revision, working tree, repository instructions, project index, development workflow and current implementation before editing. Preserve existing registry data and unrelated changes. The HTML and SRS are references. The approved experimental screen may depart from their presentation conventions.

The app uses React/Vite and TypeScript, Fastify and SQLite. Start with `src/client/visualisations/`, `docs/visualisations.md` and `docs/atlas-sources.md`. The existing server projection owns what the current viewer may see. MapLibre GL JS, Three.js and packaged offline geography are already available. Reuse existing calculations, controls, libraries and assets where they serve the task.

## Shared workspace

Use the available area beside the sidebar and below one slim top bar. Preserve direct access to all nine views, person finding, shared filters, eligible counts and contextual inspection. Keep the primary interaction visible when an inspector opens. Fit the view to the remaining space, including at laptop size. Give each view its own visual character while keeping navigation, selection and recovery familiar.

Preserve actor and registry boundaries, masking, read-only exploration, profile return and registry-switch behavior. Derive every visible mark, count, connection, label and contributor list from the same eligible projection, apart from public geographic reference features. Distinguish unavailable information from a known zero. Discard or revalidate stale selections when their underlying records change. Keep keyboard selection, visible focus and reduced-motion equivalents for actions on the scene. Preserve the existing narrow-screen routes for Comparisons, World map and Family explorer, and the existing alternatives for desktop-only views.

## Implement now

### 1. Comparisons — find a difference worth exploring

Open on a clearly labelled percentage comparison between two named groups. Give one horizontal bar chart most of the stage, with paired bars on a common scale, direct labels and a persistent colour for each group. Show five small previews for residence, home area, skills, business sectors and birth decade. Preview selection changes the main measure and retains both groups. Switching counts and percentages moves each bar with its label. Preserve group editing, exact denominators, overlaps and the existing people/business distinction.

**Acceptance journey.** Start with groups of different sizes. Spot a difference in the skills preview, expand it, switch to counts and select a bar. The chart identifies the same groups throughout, and its count agrees with the eligible contributors in the inspector. Choose an opening example that remains truthful under the active projection and handles empty groups.

### 2. World map — read one place at two scales

Make a daylight atlas with warm paper, blue water, fine boundaries, dark place names and one saturated selection accent. Use recorded residence clusters to make the distribution legible at world scale. A regional selection frames its location on the world map and opens a large, labelled inset. Preserve country and place inspection and the accounting for unmapped and unavailable residences.

**Acceptance journey.** Open northern Uganda. On a laptop, keep the world location visible while the inset shows Gulu City and Gulu District together, with their distinct boundaries, neighbouring districts, settlements and rivers. Select each Gulu area in turn and verify its boundary, name and recorded residents. Public settlement labels indicate geographic context; a residence recorded at district precision identifies the area.

### 3. Family explorer — follow a branch and keep your bearings

Open on one person and their immediate family. Give names visual priority. Place older generations above, younger generations below and partners beside each other. Expand a branch by shifting nearby relatives enough to make space while keeping the clicked person visually anchored. Following a relative keeps the traversed branches open and highlights the path. **Centre on this person** explicitly establishes a fresh starting point. Preserve recorded relationship meanings, including current and past partnerships, anonymous relatives and repeated paths to one person.

**Acceptance journey.** Follow a parent to a grandparent, expand another child of that grandparent and read the path back to the original person directly from the drawing. Then centre on the relative and verify that the new starting point is clear.

### 4. Community network — see everyone, then follow one connection

Open with one point for **every eligible person**. The unfiltered 5,000-person Population trial must show all 5,000, including isolated people and small families. Recorded family links shape the initial layout. Allow brief settling motion, then hold positions stable during exploration. At world scale, let connected groups and individual points read as a whole. Progressively reveal names and individual links as the viewer approaches.

**Acceptance journey.** From the full overview, find someone. Highlight their point before the camera travels so the viewer can see where the person sits in the crowd. At close range, show immediate connections. Follow one and reveal another layer, such as business associations, without scattering the surrounding people. Where two people share a business, show the named business and explain each recorded link. Preserve the existing layer meanings and permission rules.

### 5. Constellations — discover overlapping memberships

Compose a two-dimensional night-sky chart in indigo, with crisp stars, fine coloured lines and clearly labelled group anchors. Keep the existing grouping choices. A person has one star, including when they belong to several groups. Selecting another group draws its lines out from the anchor. Where those lines meet stars already connected to the first group, keep those stars prominent and inspectable.

**Acceptance journey.** Select Nursing and Tailoring in a fixture with a shared member. Find the single star connected to both anchors, inspect its recorded memberships and choose **Only shared members**. Add a third group and verify that the intersection follows all selected groups. An empty intersection should be intelligible and easy to exit.

### 6. Connections flow — trace either end of a ribbon

Give origin places distinct colours that follow their ribbons to the residence column. Ribbon width represents the exact number of eligible people with that recorded pair. Keep endpoint labels and column positions steady as the viewer traces. Selecting an endpoint emphasises all connected ribbons. Selecting one ribbon brings its edges, two names, exact count and contributors into focus. Preserve the existing choice of recorded endpoint basis and treatment of unavailable values. The data establishes pairs of recorded places, with no travel chronology.

**Acceptance journey.** Select London on the residence side to reveal its recorded origins. Select one of those origins to see its other residence connections. Inspect a narrow ribbon and reconcile its count with its member list. The viewer can follow the same ribbon in either direction without chasing a moving endpoint.

### 7. Relationship matrix — ask several questions about the same pair

Use a focused, readable grid. Highlight a cell’s row and column through to both names on pointer or keyboard focus. Use a compact symbol for family relationships and printed counts for shared skills, places or visible businesses. Shading should reveal patterns at a glance. Give zero and unavailable information distinct, legible marks. Selecting a cell pins the pair and opens a plain-language explanation with the supporting records or values.

**Acceptance journey.** Pin two people and switch from family to skills to businesses. Both names stay in the same positions and the explanation updates for that pair. **Group similar rows** explicitly changes the order. Preserve the pinned pair by identity when the grid reorders. Keep the existing focused-group navigation usable.

## Authority and delivery

Codex owns implementation and verification. Choose the layout algorithms, label placement, renderer for each view, transition timing, internal modules and suitable reusable visualisation code within the approved product behavior. For outside repositories, assess task fit, local operation, licence and attribution, load cost and behavior at Population scale. A consequential new dependency, a change to persistence or data ownership, or a newly discovered product trade-off requires the user’s decision. Explain the options and recommend one, and continue independent authorised work.

Treat the workspace, seven views and cross-view integration as milestones. Keep the app runnable between them. Exercise a complete opening-to-inspection journey early, especially the network overview-to-person transition. Use focused checks after each milestone and preserve the bounded worker setup.

## Verification and handover

- **Behavior and data.** Exercise the seven acceptance journeys with compact, purpose-built fixtures through normal app entry points. Check exact counts, multiple memberships, empty results, permission changes, keyboard use, reduced motion and relevant return paths. Exercise the existing globe and galaxy through the shared navigation.
- **Scale and rendered evidence.** Use dedicated isolated Population runs. Verify the network draws all 5,000 eligible people before selection and remains navigable on zoom. Inspect full-window headless captures at the previous trial sizes, 2556 × 1276 and 1366 × 768. Capture motion for transitions that a still cannot establish, especially locating someone in the crowd and expanding a family branch. Check real names and labels for clipping, collisions and lost focus with the inspector open. Measure rendering and interaction under stated conditions; distinguish a populated frame from an empty canvas or completed data request.
- **Integration.** Run the complete project check once at integration. Review the release against the captured starting commit, resolve findings and use focused follow-ups for subsequent changes. Update the existing visualisation guide and trial instructions with delivered behavior, dependencies, attribution, measured results and remaining human checks.
- **Human acceptance.** Deliver the seven views together for a hands-on Population trial. The user will judge the clarity of the Gulu inset, orientation through network and family transitions, ease of reading overlaps and ribbons, and whether each view merits more drama or flourish.

**Document for later:** record the user’s visual and motion feedback after the trial. **Out of scope:** a globe or galaxy redesign, registry mutations, new data collection and speculative infrastructure for a later polish pass.
