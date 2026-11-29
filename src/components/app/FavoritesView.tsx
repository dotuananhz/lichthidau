import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import type { MatchRow } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/use-favorites";
import { MatchList } from "./MatchItem";
import { TeamCrest } from "./TeamCrest";

interface TeamsData { upcoming: MatchRow[]; recent: MatchRow[] }

const EMPTY: TeamsData = { upcoming: [], recent: [] };
const REFRESH_MS = 120_000;

export default function FavoritesView() {
  const { favorites, toggle } = useFavorites();
  const [data, setData] = useState<TeamsData | null>(null);
  const ids = favorites.map((t) => t.id).join(",");

  useEffect(() => {
    if (!ids) {
      setData(EMPTY);
      return;
    }
    let cancelled = false;
    const load = (first: boolean) =>
      fetch(`/api/teams?ids=${ids}`)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json() as Promise<TeamsData>;
        })
        .then((d) => !cancelled && setData(d))
        // A failed first load shows the empty state; later failures keep the data on screen.
        .catch(() => first && !cancelled && setData(EMPTY));
    load(true);
    // Refresh every 2 minutes while the tab is visible, and right away when it becomes visible.
    const timer = setInterval(() => !document.hidden && load(false), REFRESH_MS);
    const onVisible = () => !document.hidden && load(false);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ids]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardContent className="flex flex-wrap gap-2">
          {favorites.length === 0 && (
            <p className="text-muted-foreground text-sm">
              Bạn chưa theo dõi đội nào. Bấm vào <Star className="text-favorite inline size-4 fill-current" /> cạnh tên đội ở trang chủ hoặc bảng xếp hạng.
              Danh sách được lưu trên trình duyệt này, không cần đăng nhập.
            </p>
          )}
          {favorites.map((t) => (
            <Button key={t.id} variant="outline" size="sm" onClick={() => toggle(t)} title="Bỏ theo dõi">
              <TeamCrest src={t.crest} className="size-4" /> {t.name} <span className="text-muted-foreground">×</span>
            </Button>
          ))}
        </CardContent>
      </Card>
      {favorites.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b py-4 [.border-b]:pb-4"><CardTitle>Sắp đá</CardTitle></CardHeader>
            {data === null ? <CardContent className="text-muted-foreground py-6 text-sm">Đang tải…</CardContent>
              : data.upcoming.length ? <MatchList matches={data.upcoming} showDate showCompetition />
              : <CardContent className="text-muted-foreground py-6 text-sm">Chưa có lịch.</CardContent>}
          </Card>
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b py-4 [.border-b]:pb-4"><CardTitle>Kết quả gần đây</CardTitle></CardHeader>
            {data === null ? <CardContent className="text-muted-foreground py-6 text-sm">Đang tải…</CardContent>
              : data.recent.length ? <MatchList matches={data.recent} showDate showCompetition />
              : <CardContent className="text-muted-foreground py-6 text-sm">Chưa có kết quả.</CardContent>}
          </Card>
        </div>
      )}
    </div>
  );
}
