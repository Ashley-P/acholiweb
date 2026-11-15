# Acceptance and evidence

The authoritative spec is the vault's Design Handoff — AcholiWeb Local Prototype, accepted 15 November 2026. Review fixed point: 3bf3abb51cd773cd3b772c8af14f11b89575e8c4. Pre-existing uncommitted reference files, glossary and ADRs are source material, not changes created by this implementation.

## Confirmed interfaces under test

The user confirmed these on 15 November 2026:
- Fastify HTTP requests against isolated file-backed SQLite databases. These cover baseline counts, authority, field disclosure and revocation, relationships, subscriptions, full reset and close/reopen persistence. They do not establish browser wiring or real authentication.
- Headless browser journeys against the built React interface and real local backend. These cover connected user actions and rendered states. They do not establish human usability, cultural representativeness or aesthetic acceptance.

## Verification discipline

Vitest files run during implementation; typechecking runs as modules become available. Run the complete automated suite once the integrated work is ready, then rerun affected checks for review fixes. Browser tests use an isolated disposable database and never the user's data/acholiweb.sqlite. No headed/visible fallback is authorized. Preserve red/green observations where they inform implementation confidence.

## Evidence status

Implementation and verification are in progress. Final results will be recorded in completion.md; this file defines acceptance, not a claim that checks passed.
