ALTER TABLE professions ADD COLUMN role TEXT NOT NULL DEFAULT '';
ALTER TABLE professions ADD COLUMN looking_for_work INTEGER NOT NULL DEFAULT 0 CHECK (looking_for_work IN (0,1));
ALTER TABLE professions ADD COLUMN preferred_districts TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(preferred_districts));
ALTER TABLE professions ADD COLUMN fictional_cv INTEGER NOT NULL DEFAULT 0 CHECK (fictional_cv IN (0,1));

CREATE TABLE adverts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES accounts(id),
  business_id TEXT REFERENCES businesses(id),
  title TEXT NOT NULL,
  employer TEXT NOT NULL,
  district TEXT NOT NULL,
  job_type TEXT NOT NULL,
  closing_date TEXT NOT NULL,
  schedule TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT NOT NULL,
  qualifications TEXT NOT NULL,
  how_to_apply TEXT NOT NULL,
  pay REAL,
  pay_period TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed'))
);
CREATE INDEX adverts_district_status ON adverts(district,status);
