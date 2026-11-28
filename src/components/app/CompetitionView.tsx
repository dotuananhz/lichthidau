import type { MatchRow, StandingRow } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFavorites } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "./FavoriteButton";
import { MatchList } from "./MatchItem";
import { isLive } from "@/lib/status";
import { TeamCrest } from "./TeamCrest";
import { usePolling } from "./use-polling";

type Data = { upcoming: MatchRow[]; results: MatchRow[]; standings: StandingRow[] };
interface Props extends Data { code: string }

const groupLabel = (g: string) => g.replace("GROUP_", "Bảng ").replace("Group ", "Bảng ");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b py-4 [.border-b]:pb-4"><CardTitle>{title}</CardTitle></CardHeader>
      {children}
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <CardContent className="text-muted-foreground py-6 text-sm">{children}</CardContent>;
}

function StandingsTable({ rows }: { rows: StandingRow[] }) {
  const { isFavorite } = useFavorites();
  return (
    <Table className="tabular-nums">
      <TableHeader>
        <TableRow>
          <TableHead className="w-8 pl-4 text-center sm:pl-6">#</TableHead>
          <TableHead>Đội</TableHead>
          <TableHead className="text-center">Tr</TableHead>
          <TableHead className="hidden text-center sm:table-cell">T</TableHead>
          <TableHead className="hidden text-center sm:table-cell">H</TableHead>
          <TableHead className="hidden text-center sm:table-cell">B</TableHead>
          <TableHead className="text-center">HS</TableHead>
          <TableHead className="pr-4 text-center sm:pr-6">Đ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.team_id} className={cn(isFavorite(r.team_id) && "bg-favorite/10 hover:bg-favorite/15")}>
            <TableCell className="pl-4 text-center sm:pl-6">{r.position}</TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <TeamCrest src={r.team_crest} />
                <span className={cn(isFavorite(r.team_id) && "font-semibold")}>{r.team_short ?? r.team_name}</span>
                <FavoriteButton team={{ id: r.team_id, name: r.team_name, crest: r.team_crest }} className="-my-1" />
              </div>
            </TableCell>
            <TableCell className="text-center">{r.played}</TableCell>
            <TableCell className="hidden text-center sm:table-cell">{r.won}</TableCell>
            <TableCell className="hidden text-center sm:table-cell">{r.draw}</TableCell>
            <TableCell className="hidden text-center sm:table-cell">{r.lost}</TableCell>
            <TableCell className="text-center">{r.goal_diff > 0 ? `+${r.goal_diff}` : r.goal_diff}</TableCell>
            <TableCell className="pr-4 text-center font-semibold sm:pr-6">{r.points}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function CompetitionView({ code, ...initial }: Props) {
  const { upcoming, results, standings } = usePolling<Data>(`/api/competition/${code}`, initial, (d) =>
    d.upcoming.some((m) => isLive(m.status)) ? 30_000 : 120_000,
  );
  const groups = new Map<string, StandingRow[]>();
  for (const r of standings) groups.set(r.grp, [...(groups.get(r.grp) ?? []), r]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-start">
      <div className="flex flex-col gap-4">
        <Section title="Lịch thi đấu">
          {upcoming.length ? <MatchList matches={upcoming} showDate /> : <Empty>Chưa có lịch trong thời gian tới.</Empty>}
        </Section>
        <Section title="Kết quả gần đây">
          {results.length ? <MatchList matches={results} showDate /> : <Empty>Chưa có kết quả.</Empty>}
        </Section>
      </div>
      <div className="flex flex-col gap-4">
        {groups.size === 0 ? (
          <Section title="Bảng xếp hạng"><Empty>Chưa có bảng xếp hạng (cập nhật mỗi ngày lúc 3h sáng).</Empty></Section>
        ) : (
          [...groups.entries()].map(([g, rows]) => (
            <Section key={g} title={g ? `Bảng xếp hạng · ${groupLabel(g)}` : "Bảng xếp hạng"}>
              <StandingsTable rows={rows} />
            </Section>
          ))
        )}
      </div>
    </div>
  );
}
