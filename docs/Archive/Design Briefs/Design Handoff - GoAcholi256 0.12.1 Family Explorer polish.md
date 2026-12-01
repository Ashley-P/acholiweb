# Design Handoff — GoAcholi256 0.12.1 Family Explorer polish

## Objective

Make Family Explorer easy to pan with a desktop mouse and make family relationships readable from the diagram itself. A visitor looking at Henry Otim’s immediate family should be able to identify Alex’s two recorded parents and distinguish Henry’s current and former spouses before opening anyone’s details.

## Project context

Work in `E:\Projects\acholiweb`. Read `AGENTS.md`, `docs/AcholiWeb - MOC.md`, `docs/visualisations.md`, `docs/development-workflow.md` and the release policy in `CHANGELOG.md`. Inspect the current checkout and uncommitted changes before editing.

The approved target is **0.12.1**. Version 0.12.0 was delivered in `fa573fe`. Commit `dcaab86` subsequently integrated the site-wide demonstration notice. Include that notice in the 0.12.1 release summary alongside the explorer changes.

Start with `src/client/visualisations/FamilyMatrix.tsx` for layout, connector routing, selection and viewport positioning, `family-tree.ts` for traversal and repeated references, and `family-paper.css` for presentation. `FamilyMatrix.tsx` also serves Relationship Matrix. Keep the interaction changes specific to Family Explorer.

## Implement now

### Desktop mouse navigation

- In **Generations** and **Radial**, let the visitor hold the primary mouse button and drag the diagram horizontally, vertically or diagonally. The content should follow the hand. Show a grab cursor over the background and visible feedback while dragging.
- Support dragging from either empty space or the body of a person card. A normal click on a card keeps its existing selection behaviour. Once movement qualifies as a drag, releasing the button must leave selection and branch expansion as they were.
- Keep the branch `+` and `−` controls independently clickable. End the pan cleanly when the pointer is released outside the diagram or the gesture is cancelled.
- Preserve zoom, **Fit tree**, re-centring, keyboard navigation and native phone touch scrolling. Expanding or collapsing a branch should keep the card the visitor acted on in view.

### Generations layout and relationship clarity

Use the existing Scenario family as the reference case:

| Person | Recorded relationship |
|---|---|
| David Ogena `p012` and Ruth Ageno `p013` | Henry Otim’s parents |
| Rose Auma `p009` and Anna Lamaro `p011` | Henry’s current spouses |
| Peter Ojok `p010` | Henry’s former spouse and one of Alex’s parents |
| Alex Otyeno `p016` | Child of Henry `p001` and Peter `p010` |

In the current expanded diagram, Alex and Peter can each appear twice. The connector between Henry and Peter can also share part of Ruth’s parent line, creating an apparent junction. Resolve both problems in the layout:

- Show **one Alex card** in this immediate family, including when the visitor explores Alex and Peter. Make the parent links from Henry and Peter individually traceable to Alex.
- Make Henry’s current and former partnerships distinguishable. Route their connectors so Ruth’s line cannot be read as a parent link to Peter, and Rose or Anna cannot be read as Alex’s parent.
- Where a larger family needs a repeated reference, give the visitor a clear way to identify the person it refers to. Preserve meaningful connections through different branches.
- Retain the selected-person highlight and **How you’re related** panel. The explanation must stay relative to Henry after re-centring, including when part of the recorded path passes through a collapsed branch. Protected people must retain their permitted labels.

The layout correction targets **Generations**. Desktop drag navigation applies to **both** arrangements.

## Boundaries and authority

Work in **Delivery mode**. Choose the drag threshold, pointer handling, layout algorithm, connector styling and reference treatment within the behaviours above. Preserve the person records, recorded relationships, permissions, synthetic baselines and saved registries. Gender fields and spouse-pairing rules are deferred without a roadmap commitment. Other visualisations are outside this polish pass.

If a solution would require changing a recorded relationship, a disclosure rule, the release version or the agreed scope, explain the options and recommend one before making that change. Continue independent work in the meantime.

## Verification and acceptance

Run browser checks hidden against disposable registries. Extend the existing journeys in `tests/e2e/visitor-exploration.spec.ts` and `tests/e2e/visualisation-family-matrix.spec.ts` where appropriate.

| Check | Required evidence |
|---|---|
| Mouse pan and click | Perform actual mouse presses, moves and releases in both arrangements. Verify that the viewport moves on both axes. Exercise a drag starting on a card, release outside the diagram, then click a card and a branch control. Verify viewport position, selected person and expansion state independently. |
| Family readability | Exercise Henry’s Scenario family with Alex and Peter expanded. Verify one visible Alex card and the correct parent and spouse connections. Inspect the rendered connectors in light and dark themes. A DOM count alone cannot establish whether a line looks like a false junction. |
| Dense branches and navigation | Inspect an expanded Extended family branch in both themes with the detail panel open. Check repeated references, selected-line visibility, expansion and collapse anchoring, zoom, Fit tree and re-centring. |
| Existing visitor journeys | Repeat the desktop keyboard path and phone touch tour from **Find yourself** through a relative into Family Explorer. Open the relative’s profile and return to the tree. Confirm that the selection and Henry-relative explanation remain understandable. |

Run the focused checks during implementation, then `npm run verify -- check` on the integrated result. Record the interactions exercised and the rendered states inspected. The owner’s visual acceptance question is **“Looking only at this diagram, who are Alex’s parents, and which of Henry’s spouses are current?”** Report that judgment and hands-on device testing separately from automated evidence.

## Documentation and release

Update `docs/visualisations.md` with the mouse controls and the meaning of any revised reference treatment. Apply **0.12.1** to application metadata and displayed version together. Update the changelog, in-app release notes, project index and release record, including verification results and the final local delivery commit. Tagging and publishing require separate authorization.

## Skills to use

- Use $design-ux to refine drag versus click, preserve the visitor’s place and verify mouse, keyboard and touch journeys.
- Use $visual-design to make parentage, partnerships, repeated references and the selected branch legible in both themes.
- Use $make-it-so to integrate the approved changes, run verification and close the local 0.12.1 release.

## Suggested Codex settings

**GPT-6.2 Sol, High.** The scope is bounded, but pointer gestures, branch expansion and viewport anchoring interact closely enough to warrant careful implementation and rendered verification.
