ALTER TABLE requests ADD COLUMN bundle_id TEXT;
UPDATE requests SET bundle_id=id;
CREATE TABLE grants (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES people(id),
 recipient_id TEXT NOT NULL REFERENCES accounts(id), field TEXT NOT NULL CHECK(field IN ('email','phone','identity')),
 source TEXT NOT NULL CHECK(source IN ('request','proactive')), UNIQUE(person_id,recipient_id,field)
);
INSERT INTO grants SELECT id,person_id,requester_id,field,'request' FROM requests WHERE status='approved';
CREATE TABLE associations (
 id TEXT PRIMARY KEY, person_id TEXT NOT NULL REFERENCES people(id), business_id TEXT NOT NULL REFERENCES businesses(id),
 role TEXT NOT NULL, visibility TEXT NOT NULL CHECK(visibility IN ('hidden','associate','role')),
 status TEXT NOT NULL CHECK(status IN ('active','ended'))
);
CREATE UNIQUE INDEX active_association ON associations(person_id,business_id) WHERE status='active';
CREATE TABLE proposals (
 id TEXT PRIMARY KEY, type TEXT NOT NULL CHECK(type IN ('family','business')),
 action TEXT NOT NULL CHECK(action IN ('add','remove','associate','role')),
 status TEXT NOT NULL CHECK(status IN ('pending','approved','declined','cancelled','escalated')),
 proposer_id TEXT NOT NULL REFERENCES accounts(id), proposer_person_id TEXT NOT NULL REFERENCES people(id),
 person_id TEXT NOT NULL REFERENCES people(id), other_person_id TEXT REFERENCES people(id),
 business_id TEXT REFERENCES businesses(id), relationship_id TEXT,
 association_id TEXT REFERENCES associations(id), payload TEXT NOT NULL CHECK(json_valid(payload)),
 reason TEXT NOT NULL, explanation TEXT NOT NULL DEFAULT ''
);
CREATE TABLE request_updates (
 id TEXT PRIMARY KEY, recipient_id TEXT NOT NULL REFERENCES accounts(id),
 person_id TEXT REFERENCES people(id), other_person_id TEXT REFERENCES people(id),
 business_id TEXT REFERENCES businesses(id), message TEXT NOT NULL
);
CREATE INDEX grants_recipient ON grants(recipient_id);
CREATE INDEX proposals_person ON proposals(person_id);
CREATE INDEX updates_recipient ON request_updates(recipient_id);
