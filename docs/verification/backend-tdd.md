# Backend verification for 0.1.0

Assessment date: 15 November 2026. The approved test interface is Fastify injection with a real, isolated file-backed SQLite database. Tests use public HTTP routes only; restart is observed by closing and reopening the application, and reset is observed through complete HTTP snapshots. No real participant data or desktop windows are used.

## Observed red and green cycles

The first bootstrap test was written before the implementation, but its first command was blocked because dependency installation had not finished (`vitest is not recognized`). It passed when installation and the initial backend implementation were available. This is tooling evidence, not a behavioral red result. Several subsequent acceptance checks passed on first execution; they are coverage, not claimed test-first development.

The following regression slices produced actual failing assertions before the fixes:

| Scenario | Observed red | Fix and observed green |
| --- | --- | --- |
| Cross-origin PATCH | 200 instead of 403 | Reject origins outside the application's loopback HTTP origin; add no-store responses. |
| Clear uncertain-age child flag without adult evidence | 200 instead of 400 | Require an established adult birth year before making that record public. |
| Change an existing spouse to a minor | 200 instead of 400 | Reject age changes invalidating existing spouse links. |
| Make existing spouses ancestors by adding a parent link | 201 instead of 400 | Check all existing spouse links within the insertion transaction and roll back invalid ancestry. |
| Repeated search query parameters | 500 instead of 400 | Validate query string shapes at the HTTP interface. |
| Clear a known minor's flag, then birth year | 200 instead of 400 | Preserve protection based on prior computed minority as well as the explicit child marker. |
| Add parent link that makes an existing unknown-age spouse an uncertain-age child | 201 instead of 400 | Require adulthood evidence before inserting that parent link. |

The two-step privacy failure was minimized to two PATCH calls against p005. Ranked hypotheses were the prior child-flag guard (confirmed), PATCH merge losing the prior year (not supported), and an unintended grant (not supported). Strengthening the guard made the original two-call HTTP repro pass. No debug instrumentation was added.

Commands used: `npm test -- tests/api.test.ts`, then focused `-t` name filters for later regression slices; `npm run typecheck` regularly. Parent delivery verification records the final full-suite result separately.

## What the checks cover

- Versioned 500-person baseline and curated review accounts.
- Self/steward/admin authority, cross-record relationship changes, and transfer of control when linking an account.
- Both account creation paths and file-backed persistence across normal restart.
- Hidden minor identity/contact data absent from directories, search, family projections and professional discovery; adult descendants remain visible.
- Separate requester and approver accounts exercise approval, denial, re-request and revocation. Identity grants do not grant phone/email; access remains requester-specific.
- Subscriber-only professional/business writes, retained access to owned saved records after subscription is off, and free family/consent operations.
- Complete confirmed reset restores people, accounts, stewardship, links, professions, businesses, requests/grants and aggregates, removing newly created identities.
- Relationship self-links, ancestry cycles, duplicate spouse/parent links, impossible dates, invalidation through later edits, grandparents and incomplete relatives without marriage.
- Malformed search parameters, local-origin mutation guard and no-store headers.

## Deliberate limits

The prototype records birth years, not birthdays. It conservatively restricts identities through the entire year of the 18th birthday; adulthood is established from the following year. Unknown-age records explicitly marked as children, including unknown-age children added through parent links, remain restricted. This avoids prematurely disclosing an under-18 identity but can hide an already-18 person's identity until the following year. Exact birthdays and verified adulthood are outside this prototype field set.

The identity selector is deliberately password-free. Direct HTTP callers can select another demo account; these checks prove actor-specific rules, not authentication of the computer operator. No browser timing, keyboard accessibility, human usability, cultural representativeness or production concurrency claim follows from this test file. Headless browser checks and rendered inspection are separate delivery evidence.
