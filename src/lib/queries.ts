import { env } from "cloudflare:workers";
import { vnDayRangeUtc } from "./time";

export interface MatchRow {
  id: number;
  utc_date: string;
  status: string;
  matchday: number | null;
  stage: string | null;
  home_score: number | null;
  away_score: number | null;
  competition_code: string;
  competition_name: string;
  competition_emblem: string | null;
  home_team_id: number | null;
  away_team_id: number | null;
  home_name: string | null;
  home_short: string | null;
  home_crest: string | null;
  away_name: string | null;
  away_short: string | null;
  away_crest: string | null;
}

const MATCH_SELECT = `
  SELECT m.id, m.utc_date, m.home_team_id, m.away_team_id, m.status, m.matchday, m.stage, m.home_score, m.away_score,
         c.code AS competition_code, c.name AS competition_name, c.emblem AS competition_emblem,
         h.name AS home_name, h.short_name AS home_short, h.crest AS home_crest,
         a.name AS away_name, a.short_name AS away_short, a.crest AS away_crest
  FROM matches m
  JOIN competitions c ON c.id = m.competition_id
  LEFT JOIN teams h ON h.id = m.home_team_id
  LEFT JOIN teams a ON a.id = m.away_team_id`;

/** Matches on one calendar day in Vietnam time. */
export async function matchesOnDay(day: string): Promise<MatchRow[]> {
  const { start, end } = vnDayRangeUtc(day);
  const { results } = await env.DB.prepare(
    `${MATCH_SELECT} WHERE m.utc_date >= ?1 AND m.utc_date < ?2 ORDER BY m.utc_date, m.id`,
  )
    .bind(start, end)
    .all<MatchRow>();
  return results;
}

/** Upcoming (`next`) or finished (`past`) matches of one competition. */
export async function competitionMatches(code: string, direction: "next" | "past", limit = 20): Promise<MatchRow[]> {
  const now = new Date().toISOString();
  const sql =
    direction === "next"
      ? `${MATCH_SELECT} WHERE c.code = ?1 AND m.utc_date >= ?2 AND m.status NOT IN ('FINISHED','AWARDED') ORDER BY m.utc_date LIMIT ?3`
      : `${MATCH_SELECT} WHERE c.code = ?1 AND m.status IN ('FINISHED','AWARDED') ORDER BY m.utc_date DESC LIMIT ?3`;
  const { results } = await env.DB.prepare(sql).bind(code, now, limit).all<MatchRow>();
  return results;
}

export interface StandingRow {
  team_id: number;
  grp: string;
  position: number;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
  form: string | null;
  team_name: string;
  team_short: string | null;
  team_crest: string | null;
}

/** Overall (TOTAL) standings of one competition, grouped and ordered by position. */
export async function standings(code: string): Promise<StandingRow[]> {
  const { results } = await env.DB.prepare(
    `SELECT s.team_id, s.grp, s.position, s.played, s.won, s.draw, s.lost, s.goals_for, s.goals_against,
            s.goal_diff, s.points, s.form, t.name AS team_name, t.short_name AS team_short, t.crest AS team_crest
     FROM standings s
     JOIN competitions c ON c.id = s.competition_id
     JOIN teams t ON t.id = s.team_id
     WHERE c.code = ?1 AND s.type = 'TOTAL'
     ORDER BY s.grp, s.position`,
  )
    .bind(code)
    .all<StandingRow>();
  return results;
}

/** Finish time of the last successful match sync, shown as "Cập nhật lúc ...". */
export async function lastSync(): Promise<string | null> {
  const row = await env.DB.prepare(
    `SELECT finished_at FROM sync_runs WHERE status = 'ok' AND task = 'recent' ORDER BY id DESC LIMIT 1`,
  ).first<{ finished_at: string }>();
  return row?.finished_at ?? null;
}

/** Upcoming matches and recent results for a set of teams (favorites page). */
export async function teamsMatches(teamIds: number[]): Promise<{ upcoming: MatchRow[]; recent: MatchRow[] }> {
  if (teamIds.length === 0) return { upcoming: [], recent: [] };
  const ph = teamIds.map((_, i) => `?${i + 2}`).join(",");
  const now = new Date().toISOString();
  const where = `(m.home_team_id IN (${ph}) OR m.away_team_id IN (${ph}))`;
  const [up, rec] = await env.DB.batch<MatchRow>([
    env.DB.prepare(`${MATCH_SELECT} WHERE ${where} AND m.utc_date >= ?1 AND m.status NOT IN ('FINISHED','AWARDED') ORDER BY m.utc_date LIMIT 30`).bind(now, ...teamIds),
    env.DB.prepare(`${MATCH_SELECT} WHERE ${where} AND m.status IN ('FINISHED','AWARDED') AND m.utc_date <= ?1 ORDER BY m.utc_date DESC LIMIT 15`).bind(now, ...teamIds),
  ]);
  return { upcoming: up.results, recent: rec.results };
}
