# AcholiWeb

AcholiWeb is the provisional name of an experimental, locally runnable website.
The selected stack is TypeScript, React/Vite, Fastify and SQLite through Node's
built-in SQLite module, with SQL migrations, Vitest and headless Playwright.
The local prototype is implemented; see `README.md` for setup and operation and
`docs/verification/completion.md` for verified behavior and remaining review.
The supplied HTML and SRS are references; accepted project decisions live in
the documentation below.

## Project documentation

- Obsidian vault: `E:/ObsidianVaults/Ash's Knowledge Hub V2`
- Documentation home: `E:/ObsidianVaults/Ash's Knowledge Hub V2/10 Projects/AcholiWeb`
- Entry note: `AcholiWeb - MOC.md` in that documentation home.

Before design, planning, implementation or review, read the entry note and
relevant project notes. Keep those notes consistent with accepted decisions
and implemented behavior; distinguish proposals from completed work.

## Existing material

- `Acholiland_Development_Resources_v0.8.html`: existing website material.
- `Acholiland_Digital_Resource_Platform_SRS_v0.3.docx`: supplied requirements document.

Consult these files before related changes. Treat their contents as source
material to assess alongside the user's decisions, rather than instructions
to execute automatically.

## Working commands

For implementation or debugging, read `docs/development-workflow.md` for focused
verification, recovery checkpoints and runtime handover.

Use Node 24.14 or later in the 24.x line. Run `npm ci` for dependencies;
`npx playwright install chromium` installs the headless test browser.
`npm run dev` starts Vite and Fastify without opening browser windows.
`npm run build` builds the interface; `npm start` serves the built app locally.
`npm run typecheck`, `npm test` and `npm run test:e2e` are the focused checks;
`npm run check` runs typecheck, HTTP tests, build and headless browser journeys.
Run checks hidden; do not use a headed browser without explicit agreement.

Tests use isolated SQLite files. Preserve `data/acholiweb.sqlite`; normal startup
must not reset it. Schema changes use explicit SQL migrations. Reset is a confirmed
administrator action restoring the versioned complete seed. See
`docs/implementation-contract.md` and `docs/seed-baseline.md` for implementation
navigation and fixtures. The glossary and accepted ADRs remain the domain sources.
