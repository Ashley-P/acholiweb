# Design Handoff — AcholiWeb Visualisations

## Objective

Codex, deliver one coordinated update adding a **Visualisations** section to AcholiWeb’s sidebar, with nine working sub-tabs spanning restrained analytical charts through expressive animated 3D exploration.

Support the existing Scenario and Population registries, including the 5,000-person Population target. Keep exploration grounded in recorded, permitted information, with clear explanations of what positions, connections, groups and counts mean.

**Mode: Delivery.** Implement and verify within the approved authority below. This brief authorises future implementation; no application changes were made during its preparation.

## Project context

Existing project:

- Repository: `E:/Projects/acholiweb`
- Vault documentation: `E:/ObsidianVaults/Ash's Knowledge Hub V2/10 Projects/AcholiWeb`
- Vault entry: `AcholiWeb - MOC.md`
- Inspected application version: **0.4.1**
- Stack: TypeScript, React/Vite, Fastify and Node’s built-in SQLite.
- Checks: Vitest and headless Playwright, with isolated file-backed databases and two capped workers.

Before changing code, inspect `AGENTS.md`, the vault entry and relevant notes, current implementation, dependencies and these repository documents:

- `docs/development-workflow.md`
laufen - `docs/implementation-contract.md`
- `docs/seed-baseline.md`
- `docs/scenario-guide.md`
- The glossary, consent glossary and accepted ADRs.

Treat the supplied HTML and SRS as references alongside accepted project decisions. Their broader diaspora fields, including relocation history, are not implemented requirements for this update.

Current capabilities and constraints:

- Overview provides clickable bars for geography, skills and business sectors.
- Family exploration currently uses a two-hop API and grouped relative buttons.
- There is no full-registry graph endpoint, map geometry, reference-coordinate catalogue or 3D rendering engine.
- Locations are free-text values with suggestions.
- Population baseline 1.1.0 supplies worldwide residences, but an existing saved Population file may still use an earlier baseline. **Do not reset it automatically.**
- Most generated families are separate small components. Their sparse connectivity is genuine fixture structure; skills and places provide additional, explicitly labelled connections.

Capture the current Git baseline before implementation and preserve unrelated work.

## Implement now

### Navigation and visual direction

Add a **Visualisations** sidebar section with the nine named sub-tabs below. Start a fresh exploration in Comparisons; remember the selected sub-tab within the open app.

Keep the surrounding application chrome consistent with its existing restrained design. Give the canvases distinct presentations, progressing from clear charts to elaborate constellations and a community galaxy.

Each sub-tab must provide its specified working representation and meaningful interaction.

| Sub-tab | Required representation and behaviour |
|---|---|
| **Comparisons** | Ranked bars and small multiples for residence, home area, recorded skills, birth decade and business sectors. Support two named filter groups within the active registry, counts and optional percentages with explicit denominators. |
| **World map** | Flat geography starting with residence counts grouped by country, with closer place-level exploration. Selecting a geographic group opens its summary and eligible members. |
| **Diaspora globe** | Rotatable 3D globe showing residence distributions and aggregated recorded endpoint connections. Switch between **Home area → residence** and **Birthplace → residence**. |
| **Family explorer** | A selected-person view with tree and radial arrangements. Show parents, children, siblings and current/past spouses; progressively expand recorded generations beyond the current two-hop limit and collapse crowded branches. |
| **Community network** | A layered graph with selectable recorded connections. Start with family links; provide clear toggles, filters and legends for the other approved layers. |
| **Constellations** | A stylised 2D arrangement with explainable grouping, inspection and navigation. |
| **Community galaxy** | An expressive 3D view with thousands of person points and animated transitions between approved arrangements, subject to honest detail levels and permissions. |
| **Connections flow** | An aggregated flow diagram for **Home area → residence** or **Birthplace → residence**, with group inspection and exact eligible counts. |
| **Relationship matrix** | A square people-by-people grid for a focused or filtered group. Select direct family links, shared skills, shared recorded places or shared visible businesses as the cell meaning. Selecting a cell explains its actual connection. |

### Connection and grouping meanings

Available network layers:

- Recorded parent/child relationships.
- Current and past spouse relationships.
- Business management.
- Visible confirmed business associations.
- Explicit membership in recorded places and skills.

Keep edge meanings distinguishable through legends and inspection. Sharing a skill or place does not establish kinship. Pending proposals are not established connections; ended associations must not appear as active associations.

Constellation and galaxy arrangements support these six bases:

1. Family connections.
2. Current residence.
3uera 3. Home area.
4. Recorded skills.
5. Business sector.
6. Birth decade.

Use visible recorded birth years for birth decades. Keep unavailable values separate and explain their treatment.

Group names and labels must describe the chosen basis. Layout proximity does not establish cultural affiliation, nationality, social closeness or a real-world community. Algorithmically inferred community categories are outside this release.

In person-level network, constellation and galaxy views:

- Represent each eligible person once.
- Preserve all visible memberships.
- Use connections, category anchors or highlights to explain overlapping memberships.
- Distinguish people from non-person nodes.
- Avoid silently assigning a “primary” skill or sector.

Family diagrams may use clearly identified references where a shared person occurs in multiple branches. They must continue to refer to one underlying record.

### Counting rules

Clearly label the entity and denominator for every measure.

- Count unique people within each people group.
- Distinguish membership totals from unique-person totals.
- People-mode business-sector charts count unique people linked through management or a visible confirmed association.
- Businesses mode counts distinct visible businesses linked to the people in that filter group.
- Deduplicate each business within a comparison group.
- Overlapping categories or comparison groups need not sum to the registry total; explain that where relevant.

Use the active registry only. Comparisons do not combine the independent registries.

Unavailable information must not be presented as proof of no connection. This distinction particularly matters in the matrix and membership-based views.

## Exploration, controls and continuity

### Read-only exploration

Selecting a person opens a readable details panel with a link to the existing profile. Selecting a group opens its summary or member list.

Dragging nodes, changing layouts and moving cameras affect presentation only. Existing profiles retain their editing controls and unsaved-edit safeguards.

Family labels must explain relationships relative to the selected person. Preserve the existing shared-parent sibling rule without inferring full/half siblings, gender roles or missing relatives.

### Shared exploration state

Carry the selected person and compatible search/place/skill filters between sub-tabs. Show active filter chips and **Clear all**.

When a view cannot represent a filter, explain that limitation and offer an explicit way to resolve it. Keep camera and layout settings specific to each view.

Remember exploration within the open app, including a round trip through a profile:

- Provide **Back to Visualisations**.
- Restore the prior compatible exploration context.
- Refresh data after returning from an edited profile.
- Preserve a compatible camera and selection where practical.

Reloading retains the application’s normal starting behaviour. Persistent layouts, bookmarks and account-level view storage are excluded.

### Identity and registry changes

Switching demo identities while in Visualisations:

- Keeps the current sub-tab open.
- Immediately removes the previous actor’s data and computed projections.
- Reloads under the new actor’s permissions.
- Revalidates selections and filters, clearing those no longer available.

This is an approved exception to the existing general return-to-Overview behaviour.

Registry changes retain the existing behaviour: return to Overview and clear exploration context. Preserve server-wide switching, captured registry context, stale-response protection and independence between registries.

### Refresh and motion

Provide **Refresh** and a visible indication of when data was loaded. Avoid silently rearranging a scene during inspection.

Provide:

- **Pause motion**
- **Reset view**
- Respect for reduced-motion settings.
- Animated arrangement transitions where appropriate.
- Optional ambient motion.

Inspection should stop distracting camera movement. Animation represents presentation changes, not historical events.

### Presentation controls

Provide suitable defaults and a contextual **Presentation** panel for applicable settings:

- Colour grouping.
- Node size.
- Label density.
- Line opacity.
- Glow and ambient motion in elaborate views.
- **Reset presentation**.

Keep data filters visibly distinct from presentation controls. Omit settings that do not apply to a view.

Codex chooses the initial art direction, layouts and sensible defaults within the approved visual range.

## Geography, data and privacy

### Offline reference geography

Bundle appropriately licensed world-map data and reference positions for recognised places. Normal operation must not require internet access, paid map services or runtime geocoding.

- Markers represent reference places, not exact personal addresses.
- Keep city, municipality and district meanings distinct.
- Handle ambiguous/custom locations as **Unmapped** rather than guessing.
- Show eligible counts and Unmapped totals.
- Preserve source, licence and attribution information.

Globe arcs and flow diagrams represent recorded endpoint pairs. They do not establish actual journeys, routes, relocation dates or migration sequences.

### Authoritative permitted data

Build the read-only graph and aggregation foundation needed for these views within the existing backend. Reuse current disclosure and consent rules.

- Apply actor permissions before deriving positions, groups, metrics or payloads.
- Protected identities may retain anonymous topology only where existing rules already permit it.
- Do not derive protected locations, birth decades or skills from hidden raw fields.
- Expose association information only under its current visibility rules. Administrator status does not create an association-visibility override.
- Report excluded/unavailable information only where current rules permit disclosing it.
- Keep datasets and caches scoped to registry context and actor.
- Prevent stale responses, computed layouts and buffers from crossing identity or registry changes.

Preserve existing people, relationships, grants, requests and associations. Do not alter seed relationships to make a visualisation denser.

## Platform and performance requirements

All nine views target desktop.

The following also use the application’s normal responsive layout:

- Comparisons.
- World map.
- Focused Family explorer.

These six are desktop-only:

- Diaspora globe.
UBLE - Community network.
- Constellations.
- Community galaxy.
- Connections flow.
- Relationship matrix.

On narrow screens, desktop-only views show a clear desktop-required notice and a link to a supported view.

If 3D is unavailable, the globe and galaxy show an explanation and links to World map or Community network. Equivalent 2D implementations of each 3D view are excluded.

Supported desktop views must provide usable search, selection, readable details and motion controls, including keyboard-accessible controls.

All eligible records must remain reachable at the 5,000-person target. Use aggregation, progressive detail, culling and bounded rendering where useful:

- Identify when displayed marks represent groups or a subset.
- Search/focus must reach any eligible person.
- Preserve exact counts and distinct-person semantics.
- Decorative elements must not masquerade as registry records.

Measure actual loading, rendering and representative interactions on this PC. Record conditions, including the rendering environment. No arbitrary frame-rate guarantee has been approved.

Escalate material performance problems before reducing the target, dropping a view or changing system boundaries. Continue independent authorised work while awaiting a consequential decision.

## Implementation authority and milestones

**Mode: Delivery.**

Decide independently:

- Suitable visualisation/rendering libraries and licensed reference data.
IABLE - Read-only API and shared data-contract design.
- Internal layout algorithms, caching and rendering techniques.
- File layout, local refactoring and routine UI wiring.
- Art direction and presentation defaults within this brief.
- Appropriate focused verification through the established test boundaries.

Preserve the current stack, local operation, privacy rules, registry isolation, persistence and SQLite durability. Keep this feature read-only; it requires no new person fields or saved-view persistence.

If investigation exposes a consequential unresolved product, architecture, cost or data-ownership choice, explain its impact, options and recommendation before committing to it.

Suggested milestones, leaving the coding sequence to Codex:

1. Shared permitted-data foundation, navigation and exploration state.
2. Comparisons, family exploration, flow and matrix.
3. Offline geographic catalogue, map and globe.
4. Network, constellation and galaxy representations.
5. Integration, presentation refinement, permissions and performance verification.

Preserve working functionality between milestones where practical. Deliver all nine views as one coordinated update.

Use the project’s relevant design, implementation and review skills. Retain focused checks during development, a complete integration check, independent Standards/Spec review, fixes and task-scoped local commits through the existing workflow.

## Acceptance criteria

### Automated and hidden verification

Verify through isolated public HTTP and headless browser boundaries:

- All nine sub-tabs provide their specified working representations.
- Graphs, groups and counts respect acting-account permissions and association visibility.
- Geography recognises supported references and handles unknown locations honestly.
- Family exploration reaches recorded generations beyond two hops while preserving shared identities.
- Matrix cells distinguish unavailable information from established absence.
- Person uniqueness and overlapping membership/counting rules hold.
- Shared filters, profile round trips, refresh and camera continuity behave as specified.
- Identity changes stay in the view and purge/revalidate prior context.
- Registry changes clear context without cross-registry leakage.
- Presentation, pause/reset and reduced-motion controls work.
- Responsive views and desktop-required notices follow the agreed split.
- Unsupported 3D produces the specified explanation and navigation.
- All eligible records remain reachable at Population scale.

Verify actual 3D rendering separately from fallback behaviour. A passing fallback check alone does not establish that the 3D view works.

Use compact fixtures for routine checks and dedicated Population checks for scale. Keep the existing bounded worker/isolation approach. Capture relevant screenshots and performance evidence without opening visible test windows. Obtain explicit agreement before any headed check.

### Manual and subjective acceptance

Provide evidence for reviewing:

- Visual distinction across the restrained-to-spectacular range.
- Readability, selection and navigation.
- Useful and understandable grouping.
- Comfortable motion and camera behaviour.
- Responsiveness at Population scale.

Human visual, usability and cultural acceptance remain pending until actually performed. Do not claim accessibility certification or hardware-independent performance from automated checks.

## Documentation and exclusions

Update the established repository and vault notes, including navigation, visualisation meanings, data contracts, privacy behaviour, operation, verification and dependency/geography attribution. Apply project semantic versioning and distinguish implemented, verified and human-accepted states.

Record that exports and persistent saved views were deferred, without promising a future delivery or building supporting infrastructure.

**Out of scope:**

- Image, raw-data or video exports and publishing.
- Saved/bookmarked layouts and account-level view persistence.
- Mobile implementations of the six desktop-only views.
- Separate 2D replicas of globe and galaxy.
- Continuous live scene updates or historical playback.
- Invented travel histories, cultural classifications or inferred community categories.
- New person fields, permission rules, authentication or registry synchronisation.
- Automatic reset, migration or augmentation of the user’s saved demonstration data.
- Paid or compulsory online runtime services.

This handoff defines future work. Implementation and acceptance checks have not been performed for it.