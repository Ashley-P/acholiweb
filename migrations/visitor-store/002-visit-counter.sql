CREATE TABLE visit_counter (
  id INTEGER PRIMARY KEY CHECK(id=1),
  total INTEGER NOT NULL CHECK(total>=0),
  cookie_suffix TEXT NOT NULL
);
INSERT INTO visit_counter (id, total, cookie_suffix)
VALUES (1, 0, lower(hex(randomblob(8))));
