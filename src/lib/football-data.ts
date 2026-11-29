// Minimal client for the football-data.org v4 API. Docs: https://docs.football-data.org/
const DEFAULT_BASE = "https://api.football-data.org/v4";

export interface FdTeam {
  id: number | null;
  name: string | null;
  shortName: string | null;
  tla: string | null;
  crest: string | null;
}

export interface FdMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  stage: string | null;
  group: string | null;
  lastUpdated: string;
  competition: { id: number; name: string; code: string; emblem: string | null };
  area?: { name: string };
  season: { startDate: string } | null;
  homeTeam: FdTeam;
  awayTeam: FdTeam;
  score: {
    winner: string | null;
    fullTime: { home: number | null; away: number | null };
    halfTime: { home: number | null; away: number | null };
  };
}

export interface FdStandingRow {
  position: number;
  team: FdTeam;
  playedGames: number;
  form: string | null;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
}

export interface FdStandings {
  competition: { id: number; name: string; code: string; emblem: string | null };
  area?: { name: string };
  standings: { stage: string; type: string; group: string | null; table: FdStandingRow[] }[];
}

export class FootballDataError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class FootballData {
  requests = 0;
  private token: string;
  private base: string;
  constructor(token: string, base = DEFAULT_BASE) {
    this.token = token;
    this.base = base;
  }

  private async get<T>(path: string): Promise<T> {
    this.requests++;
    const res = await fetch(this.base + path, { headers: { "X-Auth-Token": this.token } });
    if (!res.ok) {
      const body = await res.text();
      throw new FootballDataError(res.status, `football-data ${res.status} ${path}: ${body.slice(0, 200)}`);
    }
    return res.json() as Promise<T>;
  }

  /** All matches of the subscribed competitions between dateFrom and dateTo (UTC, at most 10 days). */
  async matches(dateFrom: string, dateTo: string): Promise<FdMatch[]> {
    const data = await this.get<{ matches: FdMatch[] }>(`/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`);
    return data.matches;
  }

  /** Current standings of one competition. */
  async standings(code: string): Promise<FdStandings> {
    return this.get<FdStandings>(`/competitions/${code}/standings`);
  }
}
