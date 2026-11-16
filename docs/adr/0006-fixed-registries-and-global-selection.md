# Use two fixed registries with a shared active selection

The 16 November 2026 design chooses one server-wide registry selection so all
demonstration windows use the same dataset. Scenario and Population retain
independent persisted records and reset baselines, while existing tab-local actor
behaviour remains. This replaces the single active demo without importing or
deleting its old database.

Keep selection outside resettable registry contents. Capture a registry context
for every operation and coordinate switching with submitted writes, so shared
person IDs cannot redirect writes or stale responses. The trade-off is explicit
cross-client coordination and silent draft discard on a global switch, accepted
by the user in preference to independent per-tab datasets or discard prompts.
