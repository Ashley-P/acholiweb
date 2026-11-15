# Relationship popup 0.2.0

Approved brief: combine search and selection, keep explicit new-relative creation above existing matches, use the full existing person form inside the same popup, save the person and link together, and show only relevant relationship fields. Richer discovery and profile cards are future exploration in the vault's Project Direction note, not implemented scope.

## Implementation

`RelationshipEditor.tsx` reuses PersonFields and preserves new-person drafts when returning to existing-person search. `RelativePicker.tsx` binds deliberate selections to person IDs, clears them when search text changes, and supports pointer/keyboard selection, result status/error messages and dismissal. It preserves existing sanitized search results and administrator-required markers; no profile cards or new search fields were introduced. Parent/child payloads are current without dates; spouses conditionally include their optional dates.

`POST /api/people/:id/relatives` anchors the operation on an authorized existing person. Registry.createRelative validates the new person's fields and owns one transaction around creation and relationship insertion. The old relationship route and the new compound route share validation/insertion logic; the old route still accepts its existing metadata. Failed relationship validation rolls back the inserted person. New people are accountless and stewarded by the creator. No schema, baseline, driver or permission changes.

## Observed checks

The first HTTP regression failed with404 before the compound route existed, then passed with201. Six focused HTTP checks passed: full child fields/shared link/no account, rollback for invalid parent/spouse/date cases, unauthorized-anchor rejection, and unknown-age privacy plus parent/past-spouse creation.

The first browser journey failed because the combined Find a relative control did not exist, then passed after implementation. Focused browser checks cover full child creation, repeated names and explicit IDs, keyboard selection, clearing stale selection, no implicit creation, mode-switch draft retention, failed-save retention/rollback, cancellation, and contextual spouse/child fields.

A browser regression caught a first-click failure: closing the result list on blur moved the Save button between mouse-down and mouse-up. Ranked causes were layout movement, native validation and stale selection. Delaying pointer dismissal until click while keeping keyboard-focus dismissal made the original failing sequence pass. A smaller test initially assumed an empty list had visible geometry; that test-fixture assertion was corrected to use a real result. No timeouts were increased and no debug instrumentation was added.

The complete `npm run check` passed: typechecking, all 24 integration checks, production build and all 18 headless browser journeys. The final browser report records zero failures, skips or retries; Vitest records all four files passing. Desktop and 390-pixel mobile picker/form captures were inspected: results and fields remain readable, and the longer mobile form scrolls inside the dialog without horizontal document overflow. Test-server data and state markers were removed by teardown. All checks used isolated data without visible browser windows. Human usability and assistive-technology acceptance remain pending.

Independent Standards and Spec review used the staged implementation against starting commit `a3631aa02b728afa3f0a0f1e48e0b651fc140657`, before the requested local commit. Standards: zero findings, including no actionable baseline smells. Spec: zero findings for missing/partial requirements, scope creep or incorrect behavior. Review agents made no edits or redundant check runs.
