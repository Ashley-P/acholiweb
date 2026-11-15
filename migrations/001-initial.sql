CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  birth_year INTEGER,
  is_child INTEGER NOT NULL CHECK (is_child IN (0, 1)),
  residence TEXT NOT NULL,
  home_area TEXT NOT NULL,
  birthplace TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  steward_id TEXT REFERENCES accounts(id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL UNIQUE REFERENCES people(id),
  label TEXT NOT NULL,
  admin INTEGER NOT NULL CHECK (admin IN (0, 1)),
  subscriber INTEGER NOT NULL CHECK (subscriber IN (0, 1)),
  scenario TEXT
);

CREATE TABLE relationships (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('parent', 'spouse')),
  from_id TEXT NOT NULL REFERENCES people(id),
  to_id TEXT NOT NULL REFERENCES people(id),
  status TEXT NOT NULL CHECK (status IN ('current', 'past')),
  start_date TEXT,
  end_date TEXT,
  CHECK (from_id <> to_id),
  CHECK (type <> 'parent' OR status = 'current'),
  CHECK (start_date IS NULL OR end_date IS NULL OR start_date <= end_date),
  UNIQUE (type, from_id, to_id)
);

CREATE TABLE professions (
  person_id TEXT PRIMARY KEY REFERENCES people(id),
  skills TEXT NOT NULL CHECK (json_valid(skills)),
  available INTEGER NOT NULL CHECK (available IN (0, 1))
);

CREATE TABLE businesses (
  id TEXT PRIMARY KEY,
  manager_id TEXT NOT NULL REFERENCES accounts(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  available INTEGER NOT NULL CHECK (available IN (0, 1))
);

CREATE TABLE requests (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id),
  requester_id TEXT NOT NULL REFERENCES accounts(id),
  field TEXT NOT NULL CHECK (field IN ('email', 'phone', 'identity')),
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'denied', 'revoked'))
);

CREATE INDEX people_steward ON people(steward_id);
CREATE INDEX relationships_from ON relationships(from_id);
CREATE INDEX relationships_to ON relationships(to_id);
CREATE INDEX businesses_manager ON businesses(manager_id);
CREATE INDEX requests_person ON requests(person_id);
CREATE INDEX requests_requester ON requests(requester_id);
