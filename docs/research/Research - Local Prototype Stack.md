# Research — local prototype stack

Checked: 15 November 2026. **Core stack accepted after review; not implemented.**
TypeScript, React/Vite, Fastify, SQLite through the built-in Node module, explicit
SQL migrations, Vitest and headless Playwright are accepted. Recharts and the
proposed local integration details below remain recommendations. See
[Project Direction](<../design/Project Direction.md>) for accepted scope and the ongoing interview.

## Recommendation

Use **TypeScript, React with Vite, a Fastify backend, and a file-backed SQLite database through Node's built-in `node:sqlite` module**. Use npm with a committed lockfile. Start with explicit SQL migrations and a small data-access module; omit an ORM initially. Add **Vitest** for domain/API checks and **Playwright** for a few complete browser journeys. If aggregate charts are selected, use **Recharts**.

This is a design judgment for a local experiment with roughly 500 synthetic people and connected family, discovery and permission workflows. It is not a performance benchmark or a production architecture recommendation. The existing HTML is useful design material; it does not establish the framework. The supplied SRS's layered architecture and independently deployable services proposal do not select a language, framework or database product; that finding comes from the project reference review.

## Why this combination

- **React + Vite:** stateful forms, search results, permission workflows and linked views can share a component model. Vite provides React/TypeScript templates, a development server and a static asset build. Choosing React for these workflows is our judgment, rather than a requirement in the reference material. [Vite guide](https://vite.dev/guide/)
- **Fastify:** one local backend can own persistence, search and permission decisions. Its routes support JSON Schema validation and response schemas. These are useful mechanisms, but application code must still decide what each viewer may see or change. [Fastify getting started](https://fastify.dev/docs/latest/Guides/Getting-Started/)
- **SQLite through `node:sqlite`:** Node's module supports file-backed databases, bound prepared statements and foreign-key enforcement. Using the built-in module avoids adding a separately installed SQLite driver; that is a setup simplification inferred from its being part of Node, not a verified installation result on this machine. [Node v24.14.1 SQLite documentation](https://github.com/nodejs/node/blob/v24.14.1/doc/api/sqlite.md)
- **Vitest + Playwright:** Vitest fits the Vite tooling; Playwright supports real browser workflows on Windows, including headless execution. Prioritize persistent edits across restart, permission filtering, relationship integrity and reproducible reset over tests that merely repeat implementation details. [Vitest guide](https://vitest.dev/guide/), [Playwright introduction](https://playwright.dev/docs/intro)
- **Recharts, if needed:** its React chart components are a reasonable aggregate-chart option. Select the questions and interactions first. A family relationship browser has different navigation and layout needs; defer its library until that UX is agreed. [Recharts guide](https://recharts.github.io/en-US/guide/)

## Proposed local shape

Keep one repository, one backend process and one database file. During development Vite serves the UI and forwards API requests to Fastify; a built local demonstration can serve assets and API from the backend. These are proposed integration choices, not existing scripts.

Keep person identities independent of optional accounts, with relationships referring to person IDs. Store businesses, permissions and workflow state in relational tables. Browser screens should read and edit the same persisted records through the API. Begin with parameterized SQL search and indexes appropriate to the agreed filters; introduce a dedicated search engine only if demonstrated search needs justify it.

Use a fixed seed, stable IDs and an explicit reference date to generate the same fictional starting dataset. Reset should recreate that baseline deliberately; ordinary startup must preserve edits. These behaviors require implementation and verification, not merely selecting SQLite.

## Windows fit and limitations

The parent investigation verified Node **v24.14.1**, npm **11.11.0** and Python **3.10.6** on the user's Windows machine. The checked Vite and Vitest guides' stated Node minimums are below the installed Node version. This supports trying the installed runtime first; it does not prove that an unselected package combination installs or runs. Pin compatible dependencies when implementation starts. No installation or runtime compatibility test was performed for this research. [Vite compatibility note](https://vite.dev/guide/), [Vitest requirements](https://vitest.dev/guide/)

Parent follow-up verification: the installed Node runtime successfully opened an
in-memory `DatabaseSync` database and executed `select 1 as ok`, returning `1`.
Node emitted its experimental-feature warning. This verifies basic module
availability only; no project dependencies were installed, and file-backed
write/read, restart persistence and full stack compatibility remain unverified.

**Material proposed shortcut:** the exact Node v24.14.1 SQLite documentation marks this API as **Stability 1.1 — active development**, and `DatabaseSync` operations execute synchronously. Current unversioned Node documentation differs, so implementation must use the installed runtime's API. For this bounded local dataset, accepting that maturity and synchronous access is a reasonable proposal, with short queries and a narrow data-access boundary. Revisit the driver and concurrency strategy if queries become slow, the runtime changes or shared hosted use enters scope. A restart/write/read check on the actual machine remains necessary. [Version-specific SQLite documentation](https://github.com/nodejs/node/blob/v24.14.1/doc/api/sqlite.md)

One backend departs from the SRS's independently deployed services proposal to reduce local orchestration. Restoring independent services would require explicit service boundaries, deployment configuration and integration checks. Authentication, account simulation, editing authority, permission scope and chart behavior remain interview decisions; the stack does not settle them. Production readiness, realistic load and real-person data handling are outside this research.
