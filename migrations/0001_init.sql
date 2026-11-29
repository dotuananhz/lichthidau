-- Primary keys reuse the ids from football-data.org.

CREATE TABLE competitions (
  id         INTEGER PRIMARY KEY,
  code       TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  emblem     TEXT,
  area_name  TEXT
);

CREATE TABLE teams (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  short_name  TEXT,
  tla         TEXT,
  crest       TEXT
);

CREATE TABLE matches (
  id              INTEGER PRIMARY KEY,
  competition_id  INTEGER NOT NULL REFERENCES competitions(id),
  season_start    TEXT,
  matchday        INTEGER,
  stage           TEXT,
  grp             TEXT,
  utc_date        TEXT NOT NULL,           -- ISO 8601, UTC
  status          TEXT NOT NULL,           -- SCHEDULED, TIMED, IN_PLAY, PAUSED, FINISHED, ...
  home_team_id    INTEGER REFERENCES teams(id),
  away_team_id    INTEGER REFERENCES teams(id),
  home_score      INTEGER,
  away_score      INTEGER,
  ht_home         INTEGER,
  ht_away         INTEGER,
  winner          TEXT,
  last_updated    TEXT
);
CREATE INDEX idx_matches_date ON matches(utc_date);
CREATE INDEX idx_matches_comp_date ON matches(competition_id, utc_date);

CREATE TABLE standings (
  competition_id  INTEGER NOT NULL REFERENCES competitions(id),
  type            TEXT NOT NULL,           -- TOTAL, HOME, AWAY
  grp             TEXT NOT NULL DEFAULT '',
  team_id         INTEGER NOT NULL REFERENCES teams(id),
  position        INTEGER NOT NULL,
  played          INTEGER NOT NULL,
  won             INTEGER NOT NULL,
  draw            INTEGER NOT NULL,
  lost            INTEGER NOT NULL,
  goals_for       INTEGER NOT NULL,
  goals_against   INTEGER NOT NULL,
  goal_diff       INTEGER NOT NULL,
  points          INTEGER NOT NULL,
  form            TEXT,
  PRIMARY KEY (competition_id, type, grp, team_id)
);

CREATE TABLE sync_runs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  task          TEXT NOT NULL,
  started_at    TEXT NOT NULL,
  finished_at   TEXT,
  requests      INTEGER NOT NULL DEFAULT 0,
  rows_written  INTEGER NOT NULL DEFAULT 0,
  status        TEXT NOT NULL,             -- ok, error
  error         TEXT
);
