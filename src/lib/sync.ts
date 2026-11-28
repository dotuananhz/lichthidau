import { FootballData, type FdMatch, type FdStandings, type FdTeam } from "./football-data.ts";
import { COMPETITIONS, isTracked } from "./competitions.ts";
import { utcDay } from "./time.ts";

// Mọi câu upsert đều có WHERE ... IS NOT excluded...: dòng không đổi thì không bị ghi lại,
// nhờ vậy số dòng ghi mỗi ngày nằm xa giới hạn 100.000 của D1 gói free.

function teamStmt(db: D1Database, t: FdTeam) {
  return db
    .prepare(
      `INSERT INTO teams (id, name, short_name, tla, crest) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, short_name = excluded.short_name,
         tla = excluded.tla, crest = excluded.crest
       WHERE teams.name IS NOT excluded.name OR teams.short_name IS NOT excluded.short_name
         OR teams.tla IS NOT excluded.tla OR teams.crest IS NOT excluded.crest`,
    )
    .bind(t.id, t.name ?? "?", t.shortName, t.tla, t.crest);
}

function competitionStmt(db: D1Database, c: FdMatch["competition"], areaName: string | null) {
  return db
    .prepare(
      `INSERT INTO competitions (id, code, name, emblem, area_name) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(id) DO UPDATE SET code = excluded.code, name = excluded.name,
         emblem = excluded.emblem, area_name = COALESCE(excluded.area_name, competitions.area_name)
       WHERE competitions.name IS NOT excluded.name OR competitions.emblem IS NOT excluded.emblem
         OR competitions.code IS NOT excluded.code
         OR (excluded.area_name IS NOT NULL AND competitions.area_name IS NOT excluded.area_name)`,
    )
    .bind(c.id, c.code, c.name, c.emblem, areaName);
}

function matchStmt(db: D1Database, m: FdMatch) {
  return db
    .prepare(
      `INSERT INTO matches (id, competition_id, season_start, matchday, stage, grp, utc_date, status,
         home_team_id, away_team_id, home_score, away_score, ht_home, ht_away, winner, last_updated)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)
       ON CONFLICT(id) DO UPDATE SET competition_id = excluded.competition_id,
         season_start = excluded.season_start, matchday = excluded.matchday, stage = excluded.stage,
         grp = excluded.grp, utc_date = excluded.utc_date, status = excluded.status,
         home_team_id = excluded.home_team_id, away_team_id = excluded.away_team_id,
         home_score = excluded.home_score, away_score = excluded.away_score,
         ht_home = excluded.ht_home, ht_away = excluded.ht_away, winner = excluded.winner,
         last_updated = excluded.last_updated
       WHERE matches.last_updated IS NOT excluded.last_updated
         OR matches.status IS NOT excluded.status
         OR matches.home_score IS NOT excluded.home_score
         OR matches.away_score IS NOT excluded.away_score
         OR matches.utc_date IS NOT excluded.utc_date`,
    )
    .bind(
      m.id,
      m.competition.id,
      m.season?.startDate ?? null,
      m.matchday,
      m.stage,
      m.group,
      m.utcDate,
      m.status,
      m.homeTeam.id,
      m.awayTeam.id,
      m.score.fullTime.home,
      m.score.fullTime.away,
      m.score.halfTime.home,
      m.score.halfTime.away,
      m.score.winner,
      m.lastUpdated,
    );
}

async function runBatch(db: D1Database, stmts: D1PreparedStatement[]): Promise<number> {
  if (stmts.length === 0) return 0;
  const results = await db.batch(stmts);
  return results.reduce((n, r) => n + (r.meta.changes ?? 0), 0);
}

export async function saveMatches(db: D1Database, all: FdMatch[]): Promise<number> {
  // API trả về mọi giải trong gói; chỉ giữ những giải đang theo dõi.
  const matches = all.filter((m) => isTracked(m.competition.code));
  const comps = new Map<number, FdMatch>();
  const teams = new Map<number, FdTeam>();
  for (const m of matches) {
    comps.set(m.competition.id, m);
    if (m.homeTeam.id) teams.set(m.homeTeam.id, m.homeTeam);
    if (m.awayTeam.id) teams.set(m.awayTeam.id, m.awayTeam);
  }
  return runBatch(db, [
    ...[...comps.values()].map((m) => competitionStmt(db, m.competition, m.area?.name ?? null)),
    ...[...teams.values()].map((t) => teamStmt(db, t)),
    ...matches.map((m) => matchStmt(db, m)),
  ]);
}

export async function saveStandings(db: D1Database, s: FdStandings): Promise<number> {
  const stmts: D1PreparedStatement[] = [competitionStmt(db, s.competition, s.area?.name ?? null)];
  for (const group of s.standings) {
    for (const row of group.table) {
      if (!row.team.id) continue;
      stmts.push(teamStmt(db, row.team));
      stmts.push(
        db
          .prepare(
            `INSERT INTO standings (competition_id, type, grp, team_id, position, played, won, draw, lost,
               goals_for, goals_against, goal_diff, points, form)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
             ON CONFLICT(competition_id, type, grp, team_id) DO UPDATE SET position = excluded.position,
               played = excluded.played, won = excluded.won, draw = excluded.draw, lost = excluded.lost,
               goals_for = excluded.goals_for, goals_against = excluded.goals_against,
               goal_diff = excluded.goal_diff, points = excluded.points, form = excluded.form
             WHERE standings.position IS NOT excluded.position OR standings.played IS NOT excluded.played
               OR standings.points IS NOT excluded.points OR standings.goal_diff IS NOT excluded.goal_diff
               OR standings.form IS NOT excluded.form`,
          )
          .bind(
            s.competition.id,
            group.type,
            group.group ?? "",
            row.team.id,
            row.position,
            row.playedGames,
            row.won,
            row.draw,
            row.lost,
            row.goalsFor,
            row.goalsAgainst,
            row.goalDifference,
            row.points,
            row.form,
          ),
      );
    }
  }
  return runBatch(db, stmts);
}

/**
 * Việc cần làm ở phút này. Luôn lấy trận hôm qua → ngày mai (1 request).
 * Lúc 20:00 UTC (3h sáng giờ VN) trở đi, mỗi phút làm thêm 1 việc:
 * phút 0..N-1 lấy BXH của từng giải (N = số giải), phút N lấy lịch 7 ngày tới.
 * Tối đa 2 request/phút, dưới giới hạn 10 request/phút của gói Free.
 */
export type Task = { kind: "recent" } | { kind: "standings"; code: string } | { kind: "upcoming" } | { kind: "past" };

export function tasksFor(now: Date): Task[] {
  const tasks: Task[] = [{ kind: "recent" }];
  if (now.getUTCHours() === 20) {
    const minute = now.getUTCMinutes();
    if (minute < COMPETITIONS.length) tasks.push({ kind: "standings", code: COMPETITIONS[minute].code });
    else if (minute === COMPETITIONS.length) tasks.push({ kind: "upcoming" });
  }
  return tasks;
}

function taskName(t: Task) {
  return t.kind === "standings" ? `standings:${t.code}` : t.kind;
}

export async function runTask(db: D1Database, api: FootballData, task: Task, now: Date): Promise<number> {
  switch (task.kind) {
    case "recent":
      return saveMatches(db, await api.matches(utcDay(now, -1), utcDay(now, 1)));
    case "upcoming":
      return saveMatches(db, await api.matches(utcDay(now, 1), utcDay(now, 7)));
    case "past":
      // Chỉ chạy tay (/admin/sync?task=past) để nạp 7 ngày trước; hôm qua đã có trong "recent".
      return saveMatches(db, await api.matches(utcDay(now, -7), utcDay(now, -2)));
    case "standings":
      return saveStandings(db, await api.standings(task.code));
  }
}

/** Chạy một việc và ghi kết quả vào sync_runs. Lỗi được ghi lại chứ không ném ra ngoài. */
export async function runLogged(db: D1Database, token: string, task: Task, now = new Date(), baseUrl?: string) {
  const api = new FootballData(token, baseUrl || undefined);
  const startedAt = new Date().toISOString();
  let rows = 0;
  let error: string | null = null;
  try {
    rows = await runTask(db, api, task, now);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    console.error(`[sync] ${taskName(task)} lỗi:`, error);
  }
  await db
    .prepare(
      `INSERT INTO sync_runs (task, started_at, finished_at, requests, rows_written, status, error)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
    )
    .bind(taskName(task), startedAt, new Date().toISOString(), api.requests, rows, error ? "error" : "ok", error)
    .run();
  return { task: taskName(task), rows, error };
}

/** Xoá log đồng bộ cũ hơn 7 ngày để bảng sync_runs không phình to. */
export async function pruneSyncRuns(db: D1Database) {
  await db.prepare(`DELETE FROM sync_runs WHERE started_at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')`).run();
}

/** Chỉ giữ trận của 7 ngày gần nhất (xoá trận cũ hơn 8 ngày cho chắc). BXH không bị đụng tới. */
export async function pruneOldMatches(db: D1Database) {
  await db.prepare(`DELETE FROM matches WHERE utc_date < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-8 days')`).run();
}
