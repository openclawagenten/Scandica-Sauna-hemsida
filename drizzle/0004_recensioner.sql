CREATE TABLE recensioner (
  id INTEGER PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  mottaget INTEGER NOT NULL,
  betyg INTEGER NOT NULL CHECK (betyg BETWEEN 1 AND 5),
  rubrik TEXT NOT NULL,
  kommentar TEXT NOT NULL,
  upplevelsedatum TEXT NOT NULL
);
