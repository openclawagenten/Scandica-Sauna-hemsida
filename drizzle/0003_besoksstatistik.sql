CREATE TABLE IF NOT EXISTS besoksstatistik (
  dag TEXT NOT NULL,
  sida TEXT NOT NULL,
  kalla TEXT NOT NULL,
  handelse TEXT NOT NULL,
  antal INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (dag, sida, kalla, handelse)
) WITHOUT ROWID;
