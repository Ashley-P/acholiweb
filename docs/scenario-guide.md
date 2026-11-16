# Scenario and Population demonstrations

Use the Registry selector beside Demo identity. Scenario demo has 20 people,
5 accounts and 10 businesses. Population demo starts with the same core examples
plus background families, totalling 5,000 people, 1,001 accounts and 1,009 businesses.
These are fictional coverage datasets, not demographic models.

Population baseline 1.1.0 gives seeded people distinct full names and spreads
background residences across Uganda and 42 overseas countries. Its core cast
and scenario states match Scenario; home areas and birthplaces remain mainly
Uganda-based. Existing Population experiments change only through explicit reset.

The in-app Scenario guide is the detailed task reference. Its source is
`src/shared/scenario-guide.ts`, shared by both profiles. Examples assume the reset
baseline; later experiments may change their starting conditions. Opening the
guide never performs a scenario or resets data.

| Demonstration | Starting identity | Purpose |
| --- | --- | --- |
| Family explorer | Henry, `a-review` | Shared parents/grandparents, multiple current/past spouses, adult child and relative creation. Grace also has a recorded sibling. |
| Private information | Grace, `a-steward` | Decide Esther's pending protected-identity request for Sam Ocen; compare independent contact fields. |
| Sharing/revocation | Grace | Inspect the existing own-record grant and proactive grant over stewarded Grace Ayoo; compare exact revoke scopes. |
| Family addition | Alex, `a-admin` | Decide the pending Daniel → Morgan parent connection as Morgan's controller. |
| Family corrections | Alex; then Grace | Resolve the escalated Esther → Sam connection; inspect Grace's separately refused Daniel → Ruth correction and explicit escalation. |
| Business consent | Esther, `a-requester`; then Grace | Confirm the b003 association; inspect b004 Hidden Bookkeeper association and proposed Coordinator role. |
| Subscriptions | Ruth, `a-basic` | Read saved work while off, enable editing while on, retain records after turning off again. |
| Accounts/stewardship | Grace; Alex | Link an accountless person without duplication; inspect controller transfer and administrator reassignment. |
| Inline editing | Henry | Save/cancel profile edits, retain failed entries and observe deliberate silent discard when changing registry. |
| Scoped reset | Alex | Restore only the named active registry; keep the other registry's experiments. |

Use separate tabs for requester and approver if useful. They may act as different
identities, but the registry choice is global: switching in one tab changes every
connected client, discards drafts and returns to Overview. An identity absent in
the destination falls back to Henry. There is no cross-registry synchronisation.

## Reset and persistence

Only an administrator can confirm reset. Its dialog names the target registry;
the other registry and the server's active-choice metadata remain unchanged.
Ordinary restarts preserve data and selection. The old single-registry file is
left intact but is not selectable or imported. See README.md for configuration.
