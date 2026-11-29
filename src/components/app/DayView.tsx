import { useMemo } from "react";
import { Star } from "lucide-react";
import type { MatchRow } from "@/lib/queries";
import { byCode, priority } from "@/lib/competitions";
import { isLive } from "@/lib/status";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFavorites } from "@/hooks/use-favorites";
import { MatchList } from "./MatchItem";
import { TeamCrest } from "./TeamCrest";
import { formatSyncedAt, usePublishSyncedAt } from "./synced-at";
import { usePolling } from "./use-polling";

interface Props { day: string; isToday: boolean; matches: MatchRow[]; syncedAt: string | null }
type DayData = { matches: MatchRow[]; syncedAt: string | null };

const NOT_STARTED = new Set(["SCHEDULED", "TIMED"]);

/** Trận sắp bắt đầu trong 15 phút (hoặc đã tới giờ mà chưa có trạng thái đang đá). */
function kicksOffSoon(m: MatchRow, now: number) {
  const t = Date.parse(m.utc_date) - now;
  return NOT_STARTED.has(m.status) && t <= 15 * 60_000 && t > -3 * 3600_000;
}

export default function DayView({ day, isToday, matches: initialMatches, syncedAt: initialSynced }: Props) {
  const { matches, syncedAt } = usePolling<DayData>(
    `/api/matches?d=${day}`,
    { matches: initialMatches, syncedAt: initialSynced },
    (d) => {
      const live = d.matches.some((m) => isLive(m.status));
      if (!isToday && !live) return null;
      const now = Date.now();
      return live || d.matches.some((m) => kicksOffSoon(m, now)) ? 30_000 : 120_000;
    },
  );
  usePublishSyncedAt(syncedAt);
  const syncedFmt = formatSyncedAt(syncedAt);
  const { favorites, isFavorite } = useFavorites();

  const favMatches = useMemo(
    () => matches.filter((m) => isFavorite(m.home_team_id) || isFavorite(m.away_team_id)),
    [matches, isFavorite],
  );

  const groups = useMemo(() => {
    const map = new Map<string, MatchRow[]>();
    for (const m of matches) map.set(m.competition_code, [...(map.get(m.competition_code) ?? []), m]);
    return [...map.entries()].sort(([a], [b]) => priority(a) - priority(b));
  }, [matches]);

  const liveCount = matches.filter((m) => isLive(m.status)).length;

  return (
    <div className="flex flex-col gap-4">
      {(liveCount > 0 || syncedFmt) && (
        // On mobile the sync time lives in the header, so this row only shows the live count there.
        <div className={`${liveCount > 0 ? "flex" : "hidden sm:flex"} flex-wrap items-center gap-3 text-sm`}>
          {liveCount > 0 && (
            <span className="text-live flex items-center gap-1.5 font-medium">
              <span className="bg-live size-2 animate-pulse rounded-full" /> {liveCount} trận đang đá
            </span>
          )}
          {syncedFmt && <span className="text-muted-foreground hidden sm:inline">Cập nhật lúc {syncedFmt}</span>}
        </div>
      )}

      {favMatches.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b py-4 [.border-b]:pb-4">
            <CardTitle className="flex items-center gap-2">
              <Star className="text-favorite size-4 fill-current" /> Đội yêu thích
            </CardTitle>
            <CardDescription className="flex flex-wrap gap-x-3 gap-y-1">
              {favorites.map((t) => (
                <span key={t.id} className="flex items-center gap-1"><TeamCrest src={t.crest} className="size-4" />{t.name}</span>
              ))}
            </CardDescription>
          </CardHeader>
          <MatchList matches={favMatches} showCompetition />
        </Card>
      )}

      {groups.length === 0 && (
        <Card><CardContent className="text-muted-foreground text-sm">Không có trận nào của các giải đang theo dõi trong ngày này.</CardContent></Card>
      )}

      {groups.map(([code, list]) => {
          const comp = byCode(code);
          return (
            <Card key={code} className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b py-4 [.border-b]:pb-4">
                <CardTitle className="flex items-center gap-2">
                  <TeamCrest src={list[0].competition_emblem} />
                  <a href={comp ? `/giai/${comp.slug}` : "#"} className="hover:underline underline-offset-4">
                    {comp?.nameVi ?? list[0].competition_name}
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
