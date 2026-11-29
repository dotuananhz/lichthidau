import { useMemo } from "react";
import { Star } from "lucide-react";
import type { MatchRow } from "@/lib/queries";
import { byCode, priority } from "@/lib/competitions";
import { isLive } from "@/lib/status";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFavorites } from "@/hooks/use-favorites";
import { MatchList } from "./MatchItem";
import { TeamCrest } from "./TeamCrest";
import { formatSyncedAt, usePublishSyncedAt } from "./synced-at";
import { usePolling } from "./use-polling";

interface DayData {
  matches: MatchRow[];
  syncedAt: string | null;
}

interface DayViewProps extends DayData {
  /** Day being shown, YYYY-MM-DD (Vietnam time). */
  day: string;
  isToday: boolean;
}

const FAST_POLL_MS = 30_000;
const SLOW_POLL_MS = 120_000;
const KICKOFF_SOON_MS = 15 * 60_000;
const MAX_MATCH_LENGTH_MS = 3 * 60 * 60_000;
const NOT_STARTED = new Set(["SCHEDULED", "TIMED"]);

/** Kicks off within 15 minutes, or is past kickoff but not yet reported as live. */
function kicksOffSoon(match: MatchRow, now: number): boolean {
  const untilKickoff = Date.parse(match.utc_date) - now;
  return NOT_STARTED.has(match.status) && untilKickoff <= KICKOFF_SOON_MS && untilKickoff > -MAX_MATCH_LENGTH_MS;
}

/**
 * Poll quickly while matches are live or about to start, slowly otherwise. Days other than
 * today are static unless something is live (e.g. a late game that crosses midnight).
 */
function pollInterval(data: DayData, isToday: boolean): number | null {
  const anyLive = data.matches.some((m) => isLive(m.status));
  if (!isToday && !anyLive) return null;
  const now = Date.now();
  return anyLive || data.matches.some((m) => kicksOffSoon(m, now)) ? FAST_POLL_MS : SLOW_POLL_MS;
}

/** Groups matches by competition, ordered as in the competition list. */
function groupByCompetition(matches: MatchRow[]): [string, MatchRow[]][] {
  const groups = new Map<string, MatchRow[]>();
  for (const match of matches) {
    const list = groups.get(match.competition_code) ?? [];
    list.push(match);
    groups.set(match.competition_code, list);
  }
  return [...groups.entries()].sort(([a], [b]) => priority(a) - priority(b));
}

export default function DayView({ day, isToday, matches: initialMatches, syncedAt: initialSyncedAt }: DayViewProps) {
  const { matches, syncedAt } = usePolling<DayData>(
    `/api/matches?d=${day}`,
    { matches: initialMatches, syncedAt: initialSyncedAt },
    (data) => pollInterval(data, isToday),
  );
  usePublishSyncedAt(syncedAt);

  const { favorites, isFavorite } = useFavorites();
  const favoriteMatches = useMemo(
    () => matches.filter((m) => isFavorite(m.home_team_id) || isFavorite(m.away_team_id)),
    [matches, isFavorite],
  );
  const groups = useMemo(() => groupByCompetition(matches), [matches]);
  const liveCount = matches.filter((m) => isLive(m.status)).length;
  const syncedTime = formatSyncedAt(syncedAt);

  return (
    <div className="flex flex-col gap-4">
      {(liveCount > 0 || syncedTime) && (
        // On mobile the sync time is shown in the header, so this row only appears for live matches.
        <div className={cn(liveCount > 0 ? "flex" : "hidden sm:flex", "flex-wrap items-center gap-3 text-sm")}>
          {liveCount > 0 && (
            <span className="text-live flex items-center gap-1.5 font-medium">
              <span className="bg-live size-2 animate-pulse rounded-full" /> {liveCount} trận đang đá
            </span>
          )}
          {syncedTime && <span className="text-muted-foreground hidden sm:inline">Cập nhật lúc {syncedTime}</span>}
        </div>
      )}

      {favoriteMatches.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b py-4 [.border-b]:pb-4">
            <CardTitle className="flex items-center gap-2">
              <Star className="text-favorite size-4 fill-current" /> Đội yêu thích
            </CardTitle>
            <CardDescription className="flex flex-wrap gap-x-3 gap-y-1">
              {favorites.map((team) => (
                <span key={team.id} className="flex items-center gap-1">
                  <TeamCrest src={team.crest} className="size-4" />
                  {team.name}
                </span>
              ))}
            </CardDescription>
          </CardHeader>
          <MatchList matches={favoriteMatches} showCompetition />
        </Card>
      )}

      {groups.length === 0 && (
        <Card>
          <CardContent className="text-muted-foreground text-sm">
            Không có trận nào của các giải đang theo dõi trong ngày này.
          </CardContent>
        </Card>
      )}

      {groups.map(([code, list]) => {
        const competition = byCode(code);
        return (
          <Card key={code} className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b py-4 [.border-b]:pb-4">
              <CardTitle className="flex items-center gap-2">
                <TeamCrest src={list[0].competition_emblem} />
                <a href={competition ? `/giai/${competition.slug}` : "#"} className="underline-offset-4 hover:underline">
                  {competition?.nameVi ?? list[0].competition_name}
                </a>
              </CardTitle>
            </CardHeader>
            <MatchList matches={list} />
          </Card>
        );
      })}
    </div>
  );
}
