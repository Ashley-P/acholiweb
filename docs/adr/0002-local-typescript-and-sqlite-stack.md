# Use a local TypeScript application with SQLite

Use TypeScript, React/Vite, Fastify and SQLite through the installed Node
runtime's built-in SQLite module, with explicit SQL migrations, Vitest and
headless Playwright. The user accepted this stack on 15 November 2026 for a
locally runnable experiment with 500 synthetic people and persistent shared
records. One backend and a local database reduce setup and orchestration compared
with the reference SRS's independently deployed services. The installed Node
v24.14.1 SQLite module is experimental and synchronous: accepting that limitation
is a documented prototype shortcut, with data access kept behind a small module.
Revisit the driver and deployment approach if hosted use or demonstrated
concurrency/performance needs arise. Only an in-memory SQLite query has been
verified so far; application compatibility and file persistence remain untested.
