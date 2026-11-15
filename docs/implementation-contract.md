# Implementation contract 0.1.0

The accepted vault handoff owns scope. Shared response types live in src/shared/contracts.ts.
All /api routes except /api/health and initial /api/bootstrap use x-actor-id; missing/invalid actor returns 401. Bootstrap defaults to a-review. No real authentication is implied.

HTTP routes return plain JSON objects/arrays (errors: {error: string}).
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
- GET /api/insights -> Insights (only identity-visible people contribute personal geography/skills).
- POST /api/reset {confirmation:'RESET'} -> Bootstrap (admin only; resets complete baseline).

SQLite schema (snake_case; booleans INTEGER):
- meta(key TEXT PRIMARY KEY,value TEXT).
- people(id TEXT PRIMARY KEY,display_name TEXT NOT NULL,birth_year INTEGER NULL,is_child INTEGER NOT NULL,residence TEXT NOT NULL,home_area TEXT NOT NULL,birthplace TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,steward_id TEXT NULL).
- accounts(id TEXT PRIMARY KEY,person_id TEXT UNIQUE NOT NULL REFERENCES people(id),label TEXT NOT NULL,admin INTEGER NOT NULL,subscriber INTEGER NOT NULL,scenario TEXT NULL).
- relationships(id TEXT PRIMARY KEY,type TEXT NOT NULL,from_id TEXT NOT NULL REFERENCES people(id),to_id TEXT NOT NULL REFERENCES people(id),status TEXT NOT NULL,start_date TEXT NULL,end_date TEXT NULL).
- professions(person_id TEXT PRIMARY KEY REFERENCES people(id),skills TEXT NOT NULL [JSON string array],available INTEGER NOT NULL).
- businesses(id TEXT PRIMARY KEY,manager_id TEXT NOT NULL REFERENCES accounts(id),name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,location TEXT NOT NULL,available INTEGER NOT NULL).
- requests(id TEXT PRIMARY KEY,person_id TEXT NOT NULL REFERENCES people(id),requester_id TEXT NOT NULL REFERENCES accounts(id),field TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL).

Database module exports openDatabase(path): DatabaseSync, resetDatabase(db): void, PLACES: string[]. Opens apply migrations and seed only a fresh file. Reset is transactional. Registry module owns raw queries and disclosure. Seed constants: p001/a-review (multiple spouses subscriber), p002/a-steward (subscriber steward), p003/a-admin (admin subscriber), p004/a-basic (non-subscriber), p005 (restricted minor steward a-steward), p006 (uncertain-age child steward a-steward), p007 (adult accountless steward a-steward), p008/a-requester (subscriber). Other seeded accounts adults only. 500 people exactly.

Approved testing seams: Fastify injection/HTTP against isolated SQLite files and headless browser journeys. Persistence is observed by close/reopen through HTTP; no tests assert private SQL details.
