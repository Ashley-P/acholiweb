# AcholiWeb implementation scope review

Status: approved by the user on 15 November 2026, including implementation
delegation. All interview answers through questions 14–18 are accepted. This
note records the scope checkpoint; the self-contained implementation handoff
is saved in [Design Handoff - AcholiWeb Local Prototype](<Design Handoff - AcholiWeb Local Prototype.md>). No application
implementation was performed while preparing the handoff.

## Delivery status

Version **0.1.0** is implemented. The complete typecheck, 18 integration checks, production build and 11 headless browser journeys passed on 15 November 2026. Independent review is complete, with no remaining findings; human usability, visual approval and cultural review remain pending. The statements about the starting repository below describe the approved scope checkpoint. See the repository docs/verification/completion.md for delivery evidence and known limits.

## Objective and context

Build an interactive, locally runnable experiment for stakeholder feedback with
a working backend, 500 varied synthetic people and useful first visualisations.
It is unlikely to become the final product. The supplied HTML and SRS are
reference material; accepted project decisions take precedence. Explain
departures and document shortcuts, consequences and restoration work.

Project: `E:/Projects/acholiweb`.
Documentation: `docs/`.
No application scaffolding or verified project build/test commands exist yet.

## Implement now

- TypeScript, React/Vite, Fastify and file-backed SQLite through the installed
  Node runtime's built-in module; SQL migrations, Vitest and headless Playwright.
  One local backend owns persistence, search and permission decisions.
- A repeatable, versioned 500-person synthetic baseline with connected families,
  varied locations, professions, businesses, incomplete profiles and edge cases.
  Use the bounded Acholi research for names and regional anchors, allow mixed
  diaspora/spouse naming traditions, and label data as synthetic.
- Shared person identities distinct from optional member accounts. Quick account
  creation links an existing accountless person or creates a minimally described
  new person. Clearly label accounts, person-only records and scenario-based
  review accounts. Include review examples for multiple spouses and stewardship.
- Password-free demo identity switching, including a demo administrator. Backend
  routes enforce the selected actor's editing and visibility rules.
- Registration, person/family editing, member search/discovery, parent-child and
  current/past spouse links, unknown relatives and optional relationship dates.
  Children do not require a recorded marriage; grandparents follow through parents.
- Self control for account-linked people; designated stewardship otherwise, with
  the creator as initial steward. Administrator correction/reassignment and
  administrator-only changes involving records outside the actor's control.
- Restricted email, phone and minor identities, including uncertain-age child
  records. Apply restrictions consistently to member views and API/graph/search
  data. Use anonymous placeholders. Self/steward may approve or deny named
  requests and revoke requester-specific grants.
- Multiple skills/professions per person, multiple businesses per managing
  account, one manager per business and yes/no availability. Subscriber flag
  gates professional/business creation and editing; all members can browse.
  Subscription changes preserve read access to one's saved professional/business
  records. Population/family editing and consent decisions remain free.
- Initial visualisations: a person-centred family explorer, residence versus
  ancestral/home-area overview, and skills/business breakdowns.
- Persistent edits feed through to directories, searches and relevant views and
  survive normal restarts. A confirmed reset restores the entire original demo
  state, including accounts, relationships, businesses and requests.
- Maintain the glossary, ADRs and vault project notes. Record chosen versus
  implemented shortcuts, reference departures, run/reset instructions and checks.

## Document for later

Preserve the direction of further visualisation exploration after the prototype
works. Explain restoration work for real authentication, real-person data,
hosted operation, the experimental synchronous SQLite driver and reduced
workflows. Keep the deferred reference features visible without presenting them
as approved future delivery commitments.

## Explicitly outside this implementation

Real personal data, production authentication/identity verification, hosting or
publishing, payment integration, BOQ/project document libraries, AI/voice support,
internal staff HR, shared business editing, availability calendars, collaborative
edit proposals, formal disputes, automatic grant expiry, per-action undo and
historical versions. Demo administrator tools remain in scope despite staff HR
being excluded. No speculative service splitting or infrastructure for distant
features is required.

## Mode and authority

Delivery mode: Codex implements and verifies the approved brief. User owns product
behavior, data ownership and consequential architecture. Delegated within the
accepted design: file/module layout, relational schema details, migration/seed
mechanics, a minimal field set drawn from the references, flexible name inputs,
ordinary validation, query/index choices, accessible/responsive UI wiring,
chart/graph libraries and layout, and scenario fixtures.

Delegated choices must support the selected journeys, cultural/naming variation,
permission rules and local operation. They must not introduce compulsory cloud
services, real-data collection, paid runtime dependencies, broader workflows or
new system boundaries. Escalate a newly discovered consequential conflict with
options and a recommendation while continuing independent approved work.

Existing reference files and unrelated user work must be preserved. Documentation
and source inspection precede technical changes. Current Git has documentation
changes plus untracked references; this review authorises no staging or commit.

## Observable completion

- The documented local setup runs the UI and backend with persistent storage.
- The baseline contains 500 synthetic people, useful connected review scenarios
  and varied data for all three initial visualisation purposes.
- Reviewers can create/switch accounts, edit authorised records, find resulting
  changes and exercise subscriber/non-subscriber behavior.
- Field access works through separate requester and approver identities,
  including denial and revocation; restricted values are absent from unauthorised
  API responses and derived views, not just visually hidden.
- Shared relationships remain consistent; actor boundaries and invalid relation
  cases receive meaningful checks. Reset restores the same baseline, and normal
  restart preserves edits.
- Focused automated API/domain checks and headless end-to-end journeys cover
  persistence, permissions, relationships, reset and connected views. Run native
  checks hidden/offscreen; visible testing requires user agreement.
- Report automated evidence, any manual/browser inspection and unverified areas
  separately. Human usability, aesthetic acceptance and cultural representativeness
  remain user-review outcomes, not claims established by passing tests.

No unresolved product blocker remains after interview acceptance. The user has
approved the scope and delegation above and requested the final self-contained
brief for a new implementation chat. No further routine approval checkpoint is
required for preparing that brief.
