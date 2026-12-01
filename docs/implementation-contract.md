# Registry implementation contract

## Visitor demo

Ordinary startup creates one visitor catalogue under `REGISTRY_DATA_DIR/visitor-demo-v1`. Foreground `GET /api/registries` creates or resumes an opaque HTTP-only cookie. The catalogue stores a digest and the last activity time. A visitor owns one selection, an epoch and up to three independently seeded SQLite files. Tabs in that browser share the selection. Distinct browser cookies have independent selections and records. A manager opens each dataset only when needed. An exclusive catalogue connection restricts the storage directory to one backend.

`GET /api/registries?poll=1` only observes selection. An expired poll receives HTTP 410. Foreground discovery establishes a fresh Scenario after seven days of inactivity. Sweeps and access-time checks reclaim expired directories within the visitor namespace once active requests release their leases. The client renews activity on real input, including interaction on a static page.

Henry (`a-review/p001`) is the default actor. In public mode, `POST /api/accounts` creates a basic synthetic account. Linking an existing person requires stewardship and identity visibility. The HTTP-only visitor cookie and captured registry determine the scope in which a demo-created account ID can act. Other seeded accounts remain available as workflow counterparties. Bootstrap lists the selectable identities separately. The current identity survives reload in the same tab and epoch. A registry switch, reset or fresh visitor session begins as Henry. Every selectable demo identity can initiate the existing confirmed reset of its private dataset.

`GET /api/people/:id/connection` returns a term and a shortest recorded path from Henry, projecting each identity with the same permission check as the profile. A disconnected target returns an empty path. The path includes the direction and current or past status of spouse links. Tree expansion and the selected centre are presentation state.

## Registry selection and review fixtures

Explicit operator mode retains the original files, baseline versions and shared selection under `REGISTRY_DATA_DIR`. Single-file HTTP fixtures use `createApp({dbPath,seedProfile?})`. The saved legacy database is separate. For both managed modes, the request contract below applies within the owning manager.

- GET /api/registries -> RegistrySelection {activeId,epoch,registries}.
- POST /api/registries/select {id:'scenario'|'population'|'extended-family'} -> RegistrySelection.
  Any valid source actor may select; source context must be current. The switch
  waits for accepted data mutations, validates/opens its target, atomically saves
  selection and changes epoch. Failure keeps the prior selection.
- Managed data requests carry x-registry-id and x-registry-epoch; response headers
  identify the captured context. Stale/missing context returns 409. Initial
  headerless GET /api/bootstrap is allowed and includes registry context; health
  and registry discovery do not require context. Direct fixture mode is unscoped.
- Epochs are persisted monotonic decimal strings. The client polls discovery
  every second, ignores older state, includes context in cache keys and suppresses
  stale completion callbacks. Registry changes clear drafts and navigation state;
  normal navigation guards remain. Actor 401 after switching falls back to Henry.
- Bootstrap.registry optionally contains {id,epoch,label}. Reset names this target
  and restores only its stored baseline. Accepted writes remain captured in their
  original registry until completion, including disconnected callers.

Current baseline coverage is documented in docs/scenario-guide.md. ADR0006 owns
the internal operator shared-selection rationale; source types live in src/shared/registry-contracts.ts.

The [accepted prototype handoff](<design/Design Handoff - AcholiWeb Local Prototype.md>) owns scope. Shared response types live in src/shared/contracts.ts.
Consent workflow projections live in src/shared/consent-contracts.ts. ADR 0005
extends the original cross-controller family rules with proposals.
New domain terms are recorded in docs/consent-glossary.md, extending the original
local glossary without adding its pre-existing untracked contents to this change.
Data routes and registry selection use x-actor-id; missing/invalid actor returns 401. Health, registry discovery and initial bootstrap do not require an actor. Bootstrap defaults to a-review. No real authentication is implied.

HTTP routes return plain JSON objects/arrays (errors: {error: string}).
- GET /api/inbox -> {access,grants,proposals,updates,pendingCount}. Count uses current assigned authority; a pending access bundle counts once. System-generated labels are projected for the current actor.
- POST /api/request-bundles {personId,fields,reason} -> AccessRequest[]. Fields share a reason and bundle but retain individual decisions.
- POST /api/grants {personId,recipientId,fields} -> Grant[]. Controller creates explicit proactive named access; recipient receives an update.
- POST /api/grants/revoke {ids} -> {ok:true}. All IDs must be active and controlled; validation and revocation are atomic. UI previews exact scope; blanket selection is own person only.
- POST /api/relationship-proposals {action:'add',relationship:RelationshipInput,reason?} or {action:'remove',relationshipId,reason} -> Proposal or an immediate Relationship/{ok:true} when both records are controlled. Different controllers use agreement; declined corrections can explicitly escalate.
- POST /api/relationships/:id/end {endDate?} -> Relationship. Either endpoint controller can mark current spouse Past and notify the other.
- PATCH /api/proposals/:id {action:'approve'|'decline'|'cancel'|'escalate'|'resolve',explanation?,resolution?:'approve'|'decline'} -> Proposal. Checks current controller/party authority and validation at decision time; pending claims are not canonical links.
- GET /api/associations?personId=&businessId= -> Association[]. Hidden/ended associations are omitted for uninvolved actors; involved management views retain private details. Named Associate omits role for uninvolved actors.
- POST /api/associations {personId,businessId,role} -> Proposal; POST /api/associations/:id/role {role,reason?} -> Proposal. Adult member and business manager consent; subscriber-gated proposal/confirmation.
- PATCH /api/associations/:id {action:'visibility',visibility:'hidden'|'associate'|'role'} or {action:'end'} -> Association. Person owns visibility; increasing disclosure requires subscription, reducing/hiding/ending does not.
- GET /api/health -> {version}; GET /api/bootstrap -> Bootstrap.
- GET /api/people?q= -> Person[]; GET /api/people/:id -> Person.
- POST /api/people PersonInput -> Person (creator steward); PATCH /api/people/:id partial PersonInput -> Person.
- POST /api/people/:id/relatives {kind:'parent'|'child'|'spouse',person:PersonInput,status,startDate,endDate} -> {person,relationship}. The route anchors on :id and saves the new person and link in one transaction. Both endpoints require editing authority; the creator stewards the new accountless person. Parent/child creation here requires current status without dates. Existing /relationships remains compatible with earlier metadata.
- POST /api/accounts {personId} or {person: PersonInput} -> Account. Existing person must be accountless. The new account takes control; the operator can then switch to it.
- PATCH /api/accounts/:id/subscription {subscriber:boolean} -> Account (self/admin).
- PATCH /api/people/:id/steward {stewardId} -> Person (admin, accountless only).
- POST /api/relationships RelationshipInput -> Relationship; DELETE /api/relationships/:id -> {ok:true}. Both endpoints need authority over both people, or admin.
- GET /api/family/:id -> Family (two hops incl grandparents; sanitized people).
- GET /api/requests -> AccessRequest[] (own requests and decisions); POST /api/requests {personId,field,reason} -> AccessRequest; PATCH /api/requests/:id {status:'approved'|'denied'|'revoked'} -> AccessRequest.
- GET /api/professionals?q=&available=true -> Person[]; PUT /api/people/:id/professional {skills:string[],available:boolean} -> Person (owner/steward/admin plus acting subscription).
- GET /api/businesses?q=&available=true -> Business[]; POST /api/businesses BusinessInput -> Business; PATCH /api/businesses/:id partial BusinessInput -> Business. Manager/admin plus acting subscription for mutations.
- GET /api/visualisations -> VisualisationSnapshot (unique people including permitted anonymous topology, established family links, visible businesses and active, actor-visible associations). The normal captured registry headers and actor checks apply. Read [visualisation meanings and contract](visualisations.md) for disclosure and counting semantics.
- GET /api/insights -> Insights (only identity-visible people contribute personal geography/skills).
- POST /api/reset {confirmation:'RESET'} -> Bootstrap (private visitor with confirmed active dataset, or operator admin; restores complete baseline).

SQLite schema (snake_case; booleans INTEGER):
Schema 2 adds bundle IDs on requests, explicit grants, proposals, associations and
in-app updates via migration 002. Existing approved requests migrate to grants;
existing people/accounts/edits survive. Reset clears all consent state and restores
the seed grant, with unchanged baseline 1.0.0. Controller changes retain explicit
grants; requests/proposals route to the current controller. Historical base tables:
- meta(key TEXT PRIMARY KEY,value TEXT).
- people(id TEXT PRIMARY KEY,display_name TEXT NOT NULL,birth_year INTEGER NULL,is_child INTEGER NOT NULL,residence TEXT NOT NULL,home_area TEXT NOT NULL,birthplace TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,steward_id TEXT NULL).
- accounts(id TEXT PRIMARY KEY,person_id TEXT UNIQUE NOT NULL REFERENCES people(id),label TEXT NOT NULL,admin INTEGER NOT NULL,subscriber INTEGER NOT NULL,scenario TEXT NULL).
- relationships(id TEXT PRIMARY KEY,type TEXT NOT NULL,from_id TEXT NOT NULL REFERENCES people(id),to_id TEXT NOT NULL REFERENCES people(id),status TEXT NOT NULL,start_date TEXT NULL,end_date TEXT NULL).
- professions(person_id TEXT PRIMARY KEY REFERENCES people(id),skills TEXT NOT NULL [JSON string array],available INTEGER NOT NULL).
- businesses(id TEXT PRIMARY KEY,manager_id TEXT NOT NULL REFERENCES accounts(id),name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,location TEXT NOT NULL,available INTEGER NOT NULL).
- requests(id TEXT PRIMARY KEY,person_id TEXT NOT NULL REFERENCES people(id),requester_id TEXT NOT NULL REFERENCES accounts(id),field TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL).

Database module exports openDatabase(path, profile?): DatabaseSync, resetDatabase(db): void, PLACES: string[]. Opens apply migrations and seed only a fresh file. Reset is transactional. Registry module owns raw queries and disclosure. Shared core seed constants: p001/a-review (multiple spouses subscriber), p002/a-steward (subscriber steward), p003/a-admin (admin subscriber), p004/a-basic (non-subscriber), p005 (restricted minor steward a-steward), p006 (uncertain-age child steward a-steward), p007 (adult accountless steward a-steward), p008/a-requester (subscriber). Other seeded accounts adults only. Named profiles contain 20 or 5,000 people; only the legacy single-file fixture mode retains exactly 500.

Approved testing seams: Fastify injection/HTTP against isolated SQLite files and headless browser journeys. Persistence is observed by close/reopen through HTTP; no tests assert private SQL details.
