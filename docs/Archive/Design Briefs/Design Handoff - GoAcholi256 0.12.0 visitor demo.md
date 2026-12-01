# Design Handoff — GoAcholi256 0.12.0 visitor demo

## Objective

Deliver a synthetic demo that someone can explore immediately as **Henry Otim**. A first-time visitor on a phone should be able to take a guided tour, find Henry in Community Network, follow a relative into Family Explorer, and understand how that person is related to Henry. The visitor can then try the registry’s workflows against their own data and reset their changes.

## Project context

Work in `E:\Projects\acholiweb`. Read the root `AGENTS.md`, the project index at `docs/AcholiWeb - MOC.md`, the release policy in `CHANGELOG.md`, and `docs/development-workflow.md`. Inspect the current checkout and any unreleased changes before editing. Follow the existing TypeScript, React/Vite, Fastify and SQLite conventions.

The recorded release is **0.11.0**, delivered in `234a7ce`. The approved target is **0.12.0** because visitor isolation, onboarding and phone exploration introduce new prototype capabilities. The application version and synthetic dataset baseline versions have separate meanings.

Three existing behaviours matter to this delivery. Dataset selection currently applies across connected browsers. Family Explorer already traverses recorded relationships and derives siblings from a shared recorded parent. Community Network currently shows a **Desktop required** message on narrow screens. Build on the existing family traversal and replace the shared selection and phone fallback where the new experience requires it.

## Implement now

### One public persona across three datasets

- Use **Henry Otim** as the sole public persona in **Scenario, Population and Extended family**. Keep all three datasets in the selector and make the active one clear. Remove public identity switching and disable **Create account**, including direct account-creation submissions in public demo mode.
- Give Henry a family to explore, a business to manage, subscriber features, and meaningful examples of sending and receiving requests. A visitor should be able to send a request and approve a different incoming request without switching identities. Keep ownership and approval rules meaningful. Other synthetic people can remain counterparties in those workflows.
- In the public Extended family starting data, give Henry a plausible, recorded connection into the existing nine-generation family. Preserve saved operator registries, including Population, and the original data used for internal review.

### Private visitor progress

- Give each browser an opaque demo ID in a cookie. On first access to a dataset, create that visitor’s private working copy from a clean synthetic baseline. Create the other copies only when opened.
- Scope dataset discovery, selection, reads, writes and resets to the visitor. Resolve the public persona on the server. Refreshing or switching away and back must preserve the visitor’s progress. A write already in flight must finish against the visitor and dataset where it started.
- Keep the existing confirmed reset experience. **Start over** restores only the visitor’s active dataset. Keep their other two datasets and every other visitor’s progress intact.
- Expire progress after **seven days without visitor activity**. Background polling from an idle tab must allow expiry. A visitor returning after expiry gets a clean demo.
- Inspect `src/server/registry-manager.ts`, `src/server/database.ts` and `src/server/app.ts` first. The existing manager already accepts a storage directory and lazily opens registries. Reuse that behaviour where it fits. Make first access, reset and expiry safe when tabs overlap. Build private copies from clean seeds or safely prepared templates. Keep saved operator SQLite files out of the copy source and cleanup paths.

### First visit, Overview and sidebar

- Open an obvious **welcome pop-up** on the first visit with **Start tour** and **Skip for now**. Remember the browser’s choice, let the visitor leave at any step, and provide a discoverable replay action. The tour should guide real actions through **Find yourself**, selecting a relative and seeing the connection to Henry.
- Remove **Registry tools** and **Ready-made review scenarios** from Overview. Rebalance the page around **Explore people & families** and **Discover Acholiland**, using the existing GoAcholi256 identity and light and dark themes.
- In **Where we live. Where we belong.**, make the residence and ancestral-area lists vertically scrollable. Keep the titles visible and preserve row selection into the filtered results. Check that a phone user can scroll both the lists and the surrounding page comfortably.
- Put a fixed, clearly labelled **dummy view count at the bottom of the sidebar, immediately above What’s New**. Use the corresponding position in the phone menu. Choose a sample value and identify it as demo data.

### Community Network, Family Explorer and phones

- Add **Find yourself** to Community Network. One activation should bring Henry into view, select him and expose his details. Make it reachable by touch and keyboard.
- Show **How you’re related** on a person’s profile and in the Family Explorer detail panel. Always use Henry as the reference, including after the visitor centres the tree on another person. Follow the recorded links available to the visitor, including collapsed branches. Show a familiar relationship term when the records support one and the path that explains it. If no visible path connects the two people, say so. The lookup is read-only and must respect protected identities.
- Treat the two Family Explorer polish requests as one pass. Make it easy to identify the selected person, follow their family line through a dense branch, and continue to another relative without losing track of the connection to Henry.
- Use **one web address with a deliberately designed phone layout**. Provide phone-friendly navigation throughout, full-width space for the network and family tree, and touch-friendly person details. Give phones a useful starting visualisation. The tour must work through Community Network and Family Explorer without encountering a desktop-only screen or requiring hover.
- Check the other seven visualisations for obvious touch, navigation and layout blockers. Put the detailed mobile interaction work into Community Network and Family Explorer.

### Profile placeholders and feedback

- Use neutral illustrated portrait placeholders consistently on profiles. Preserve the existing distinction for protected identities.
- Prepare **Send feedback** to open an email draft with the destination and subject filled in. Show the configured address as copyable text. **The owner will supply the inbox later.** Until then, explain in the dialog that the feedback address is pending. Verify the configured path with a test address in an isolated environment.

## Verification and completion

Follow the project’s focused checks and run its integrated checks with disposable data. Keep browser runs hidden. Record which interactions were exercised and which judgments still need a person.

| Check | Required evidence |
|---|---|
| **Two independent visitors** | Open two independent browser contexts, both as Henry. Switch dataset, approve an incoming request, refresh and reset in one. Verify the second visitor retains their selected dataset and original pending request. Verify reset also preserves the first visitor’s edits in another dataset. |
| **Persistence and expiry** | Verify progress survives refresh and a switch away and back. Exercise seven-day expiry with controlled time, including an idle tab that continues polling. Verify expiry restores a fresh demo for the expired visitor alone. |
| **Public persona** | Exercise Henry’s profile, family, business, subscriber and request workflows. Check that public requests cannot create accounts or select a different actor. Verify the operator’s saved registries remain intact. |
| **Family connections** | Exercise a close relative, a longer recorded connection in Extended family, a person with no visible path, and a protected record. Confirm the result stays relative to Henry after re-centring and reveals only permitted information. |
| **Phone and desktop journey** | From a fresh phone-sized browser, start the pop-up tour, find Henry, select a relative and read the connection. Exercise skip, replay, touch selection and return navigation. Check the desktop keyboard path, both themes, chart scrolling, counter placement and feedback states. |
| **Visual acceptance** | Inspect rendered phone and desktop views, especially a dense family branch and the open person-details panel. Report headless viewport evidence separately from hands-on device testing and the owner’s visual acceptance. |

## Delivery, documentation and boundaries

Work in **Delivery mode**. Decide routine implementation, layout, copy, storage mechanics and verification details within the approved behaviours. If investigation exposes a consequential change to data ownership, public permissions, scope or release version, explain the options and recommend one before committing to that change. Continue independent work in the meantime.

Update the established project documentation for visitor storage and expiry, reset behaviour, family traversal, mobile support and verification. Apply **0.12.0** to the application metadata and displayed version together. Update the changelog, project index and release record with the final delivery commit. Document the synthetic shortcuts, the pending feedback address and the future replacement of the dummy counter with hosting analytics.

Hosting, publishing, tagging, real sign-ups, analytics integration and a complete mobile rebuild of all nine visualisations are outside this delivery.

## Skills to use

- Use $make-it-so to integrate the approved changes, verify the complete visitor journey and close the release against this scope.
- Use $design-ux for onboarding, phone navigation, touch interactions and the path from finding Henry to understanding a family connection.
- Use $visual-design for Overview composition, sidebar counter placement, portrait placeholders and Family Explorer legibility across themes and screen sizes.

## Suggested Codex settings

**GPT-6.2 Astra, High.** Visitor-specific storage, concurrent dataset operations and the cross-screen guided tour need coordinated implementation and end-to-end verification.
