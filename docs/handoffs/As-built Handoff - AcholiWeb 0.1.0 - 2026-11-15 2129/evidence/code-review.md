# Two-axis review of AcholiWeb 0.1.0

Independent agents reviewed the nonempty `git diff 3bf3abb...HEAD` at implementation commit `53fac5235ae0d34cfb33455c60a9f520a39bb293`. The fixed point was confirmed by the user. The originating spec is the vault's self-contained Design Handoff — AcholiWeb Local Prototype; no issue-tracker lookup was needed. Standards sources were AGENTS.md, the glossary, accepted ADRs and implementation contract. No separate CODING_STANDARDS.md or CONTRIBUTING.md existed. Pre-existing untracked reference files and design inputs were read as context, not attributed to this implementation.

## Standards

No hard documented-standard violations were found. Three P3 Fowler-baseline judgment calls were reported:

1. **Possible Duplicated Code: business category catalogue.** BusinessEditor suggested “Accommodation & food”, “Health” and “Information & communication”, while the seed used different labels for those sectors. Selecting a suggestion could split equivalent businesses into different chart bars. Share the suggestions with the baseline while keeping custom entry.
2. **Possible Duplicated Code: transaction handling.** Database and Registry independently implemented BEGIN IMMEDIATE, operation, COMMIT and ROLLBACK. Use one generic helper so later fixes apply consistently.
3. **Possible Duplicated Code: ancestry traversal.** The spouse-insertion and parent-insertion checks repeated the same recursive descendants definition. Share that definition while retaining their different consuming queries.

These were maintainability judgments, not hard rule breaches or release blockers. The broad Registry responsibility was not separately flagged because the documented design assigns queries and disclosure to that module.

Initial Standards total: **3 findings**. Worst within this axis: **P3 category-catalogue duplication**, with observable grouping inconsistency.

## Spec

No substantive Spec findings. The implementation covers the approved account paths, shared families, self/steward/admin authority, requester-specific disclosure, subscriber gates, persisted edits, complete reset and three selected visualisation purposes. No high-confidence missing requirement, scope creep or incorrect implementation was identified.

Conservative year-only adulthood handling fits keeping uncertain-age children restricted until adulthood is established. Exclusive SQLite access fits the single local backend. The review inspected source and existing verification; it did not rerun tests or establish human usability.

Spec total: **0 findings**. Worst within this axis: **none identified**.

## Resolution and independent recheck

All three Standards findings were addressed: `src/shared/catalogue.ts::BUSINESS_CATEGORIES` supplies both seed and form suggestions; `database.ts::transaction` is the single generic transaction helper; `registry.ts::ancestry` supplies the shared recursive definition. Seed category labels/order and the distinct consuming query semantics were preserved.

The new browser regression exercised the actual form suggestion and chart result: before the fix, the expected “Health and social services, 7” bar was absent; after it, the regression passed. Typechecking, the build, 17 affected API/lifecycle checks and all 11 headless journeys passed after the changes. The previously passed development-proxy regression was unaffected.

Both independent reviewers inspected the bounded fix diff. Standards confirmed all three findings resolved and no new issues. Spec found no unexpected behavior or scope change. These were source rechecks, not additional test runs.

Final summary: **Standards 0 remaining findings; worst remaining none. Spec 0 findings; worst none identified.** Review clearance and automated checks remain distinct from human acceptance.
