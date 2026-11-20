# AcholiWeb 0.2.0 relationship popup

Implemented on 15 November 2026 from the approved relationship-popup brief. One searchable selection control replaces the separate search and dropdown. Add a new relative stays above existing matches, including when matches exist. Selecting an existing person uses their stable ID; typing does not select or create a record, and changing the query clears the previous selection.

The same popup can show the full existing person form. The final submission creates the person and relationship in one transaction; cancellation creates neither, failed saves retain entries, and returning between creation and selection preserves the new-person draft. New people have no member account and are stewarded by their creator. Existing privacy, validation, editing authority and unsaved-work guards remain in force.

Parent/child links hide status and dates and submit current links without dates. Spouses offer Current/Past and optional start dates, with an end date only for Past. Hidden incompatible date values are excluded. The existing relationship endpoint continues to support earlier metadata.

Version 0.2.0 adds a workflow and compound API capability. Schema 1 and reset baseline 1.0.0 are unchanged; no migration or reset is required. Richer relative discovery and profile cards remain future exploration in [Project Direction#Future relative discovery](<../design/Project Direction.md#Future%20relative%20discovery>), with no supporting implementation added. Previous implementation notes and portable handoffs remain historical snapshots.

The complete npm run check passed: typechecking, all 24 integration checks, production build and all 18 headless browser journeys. Focused regressions first failed before the new API/control existed, then passed. Tests cover atomic rollback, authority/privacy, full-form creation, explicit stable-ID selection with duplicate names, keyboard selection, draft retention/cancellation, and contextual fields. Desktop and 390-pixel mobile captures were inspected. All checks ran hidden against isolated data. Human usability and assistive-technology acceptance remain pending.

Independent Standards and Spec review against starting commit a3631aa found zero findings on both axes. Implementation and verification detail: E:/Projects/acholiweb/docs/verification/relationship-popup.md.
