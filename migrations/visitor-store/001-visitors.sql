CREATE TABLE visitors (
  id TEXT PRIMARY KEY,
  last_activity INTEGER NOT NULL
);
CREATE INDEX visitors_by_activity ON visitors(last_activity);

-- Numeric selection generations stay comparable across tabs, restarts and expiry.
CREATE TABLE selection_clock (id INTEGER PRIMARY KEY CHECK(id=1), epoch INTEGER NOT NULL);
INSERT INTO selection_clock VALUES (1, 0);
