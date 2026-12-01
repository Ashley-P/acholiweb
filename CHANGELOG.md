# Changelog

Versions follow semantic versioning. During 0.x, minor versions introduce prototype capabilities and may change local interfaces/schema; patches fix behavior within that minor version. Schema migrations have their own integer version; the reset baseline has an independent semantic version.

## 0.12.1 — 2026-12-01

Local delivery commit `ce01d7a`.

Drag with a desktop mouse to pan either Family Explorer arrangement. Use the mouse wheel or pinch with two fingers on a phone to zoom. Generations shows Alex once in Henry’s immediate family, with a separate line from each recorded parent and distinct current and past spouse connectors. A site-wide notice explains that this is a demonstration with illustrative member data. [Delivery and verification](<docs/releases/Implementation - GoAcholi256 0.12.1.md>)

## 0.12.0 — 2026-12-01

Local delivery commit `fa573fe`.

Visitors explore as Henry Otim in three private synthetic datasets. A guided tour links Find yourself in Community Network to a relative in Family Explorer, with touch and keyboard controls and a recorded path from Henry. Confirmed Start over restores the current dataset. Seven inactive days expire the visitor’s progress. Feedback supports an owner-configured email draft. [Delivery and verification](<docs/releases/Implementation - GoAcholi256 0.12.0.md>)

## 0.11.0 — 2026-11-29

GoAcholi256 uses a redesigned Overview with live registry counts, the elephant flag, and light and dark themes. Discover Acholiland links to the census rationale, history, cultural traditions and the filterable directory. The About this demo page describes the synthetic training data and current sharing controls. [Delivery notes](<docs/releases/Implementation - GoAcholi256 0.11.0.md>)

- Community network reveals an individual’s name on hover while keeping the overview readable.
- Connections Flow can group residences by country. Unmapped residences stay visible separately from unavailable endpoints.
- Constellations has a legend for people, groups, memberships and highlights, plus a **Clear groups** action.

## 0.10.0 — 2026-11-21

The Training banner identifies the demo in every view. Contextual Help opens a short guide for common tasks. Credits gathers the map and data sources, and Send feedback opens a practice dialog with sending disabled. [Delivery notes](<docs/releases/Implementation - AcholiWeb 0.10.0.md>)

## 0.7.0 — 2026-11-16

All nine visualisations now use the desktop workspace. The seven analytical views
add a full-population network, multi-group constellations, a daylight geographic
inset, a traceable family tree, comparison previews, interactive ribbons and a
pinnable relationship matrix. See the [Population trial](docs/seven-view-trial.md).

## 0.6.0 — 2026-11-16

The Diaspora globe and Community galaxy now fill the desktop workspace. The globe
adds offline regional geography and camera landings. The galaxy lets you follow
recorded family links and explore overlapping skill groups in three dimensions.
See the [Population trial guide](docs/globe-galaxy-trial.md).

## 0.5.0 — 2026-11-16

Add a read-only Visualisations workspace with nine views of the active registry,
actor-scoped permitted data, offline reference geography, focused family
exploration and interactive 3D globe and galaxy. Schema and seed versions are unchanged.

## 0.4.1 — 2026-11-16

Improve Population seed variety: 5,000 distinct full names and 80% of generated
background residences across 59 overseas cities in 42 countries. Core Scenario
records and existing saved data remain unchanged. Population reset baseline is
1.1.0; Scenario/legacy stay 1.0.0. Bootstrap reports actual saved baseline metadata.
An explicit Population reset is required to replace an existing dataset.

## Development tooling — 2026-11-16

Use compact HTTP fixtures, two isolated test workers, one typecheck per complete
run and structured phase timings. Browser workers own dynamic-port servers and
independent registries; artifacts are unique per run/test. Add a repository-local
commit gate and reproducible isolated registry measurements. Application 0.4.0,
schema 2 and named seed baselines remain unchanged.

## 0.4.0 — 2026-11-16

Add independent Scenario (20 people) and Population (5,000 people) registries with curated consent examples and a read-only scenario guide. The active registry is shared across connected clients and persisted across restarts. Switching silently discards drafts, isolates request context and waits for submitted writes. Reset explicitly targets only the active registry. New files replace the active use of the old single-registry file, which remains intact and unlisted. Schema 2 remains unchanged; each named baseline starts at 1.0.0.

## 0.3.0 — 2026-11-16

Add unified Requests, bundled field requests, proactive named sharing and scoped revocation. Introduce controller-approved family proposals/corrections and adult business associations with role consent and person-owned visibility. Add inline profile editing, prominent siblings and actionable sidebar counts. Schema 2 migrates existing state without resetting it; baseline 1.0.0 remains unchanged. Human acceptance remains pending.

## 0.2.0 — 2026-11-15

Combine relative search and selection, with explicit new-relative creation at the top. Reuse the full person form inside the relationship popup and atomically save the person and link. Show status/date fields only when relevant to spouse relationships. Retain existing authority, privacy, validation and draft protection. Richer discovery and profile cards remain future exploration. Baseline 1.0.0 and schema 1 are unchanged.

## 0.1.1 — 2026-11-15

Add My profile between Overview and People & families, reusing the existing profile and permissions. Identity switching keeps My profile open for the selected member; following another person opens People & families, and viewing your own record highlights My profile.

## 0.1.0 — 2026-11-15

First local prototype: shared people and families, demo accounts, record stewardship, restricted-information requests and revocation, professional/business discovery, subscription simulation, connected visualisations and complete baseline reset. See docs/verification/completion.md for verified delivery status and limits.
