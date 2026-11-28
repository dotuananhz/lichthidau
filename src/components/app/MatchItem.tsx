import type { MatchRow } from "@/lib/queries";
import { formatKickoff } from "@/lib/time";
import { hasScore, isLive, statusLabel } from "@/lib/status";
import { byCode } from "@/lib/competitions";
import { Badge } from "@/components/ui/badge";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "./FavoriteButton";
import { TeamCrest } from "./TeamCrest";

const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" });

function TeamLine({ id, name, short, crest, score, showScore, winner }: {
  id: number | null; name: string | null; short: string | null; crest: string | null;
  score: number | null; showScore: boolean; winner: boolean;
}) {
  const { isFavorite } = useFavorites();
  const fav = isFavorite(id);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <TeamCrest src={crest} />
      <span className={cn("min-w-0 flex-1 truncate", fav && "font-semibold", winner && "font-semibold")}>
        {short ?? name ?? "Chưa xác định"}
      </span>
      {id != null && <FavoriteButton team={{ id, name: name ?? short ?? "", crest }} className="-my-1" />}
      <span className="w-5 text-right font-semibold tabular-nums">{showScore ? (score ?? "-") : ""}</span>
    </div>
  );
}

export function MatchItem({ m, showDate = false, showCompetition = false }: { m: MatchRow; showDate?: boolean; showCompetition?: boolean }) {
  const live = isLive(m.status);
  const scored = hasScore(m.status);
  const label = statusLabel(m.status);
  const finished = m.status === "FINISHED";
  return (
    <li className="grid grid-cols-[3.75rem_1fr] items-center gap-3 px-4 py-3 sm:px-6">
      <div className="flex flex-col gap-1 text-sm">
        {showDate && <span className="text-muted-foreground text-xs">{shortDate.format(new Date(m.utc_date))}</span>}
        <span className="tabular-nums">{formatKickoff(m.utc_date)}</span>
        {live ? (
          <Badge className="bg-live text-white px-1.5 py-0 text-[10px]">
            <span className="size-1.5 animate-pulse rounded-full bg-white" />
            {m.status === "PAUSED" ? "Nghỉ" : "Live"}
          </Badge>
        ) : label ? (
          <span className="text-muted-foreground text-xs">{label}</span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <TeamLine id={m.home_team_id} name={m.home_name} short={m.home_short} crest={m.home_crest}
          score={m.home_score} showScore={scored} winner={finished && (m.home_score ?? 0) > (m.away_score ?? 0)} />
        <TeamLine id={m.away_team_id} name={m.away_name} short={m.away_short} crest={m.away_crest}
          score={m.away_score} showScore={scored} winner={finished && (m.away_score ?? 0) > (m.home_score ?? 0)} />
        {showCompetition && (
          <span className="text-muted-foreground text-xs">{byCode(m.competition_code)?.nameVi ?? m.competition_name}</span>
        )}
      </div>
    </li>
  );
}

export function MatchList({ matches, showDate, showCompetition }: { matches: MatchRow[]; showDate?: boolean; showCompetition?: boolean }) {
  return (
    <ul className="divide-y">
      {matches.map((m) => <MatchItem key={m.id} m={m} showDate={showDate} showCompetition={showCompetition} />)}
    </ul>
  );
}
