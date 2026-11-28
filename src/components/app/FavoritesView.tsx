import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import type { MatchRow } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/use-favorites";
import { MatchList } from "./MatchItem";
import { TeamCrest } from "./TeamCrest";

type Data = { upcoming: MatchRow[]; recent: MatchRow[] };

export default function FavoritesView() {
  const { favorites, toggle } = useFavorites();
  const [data, setData] = useState<Data | null>(null);
  const ids = favorites.map((t) => t.id).join(",");

  useEffect(() => {
    if (!ids) {
      setData({ upcoming: [], recent: [] });
      return;
    }
    let cancelled = false;
    const load = (first: boolean) =>
      fetch(`/api/teams?ids=${ids}`)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json() as Promise<Data>;
        })
        .then((d) => !cancelled && setData(d))
        // Lần đầu lỗi thì hiện trống; các lần sau lỗi thì giữ dữ liệu cũ.
        .catch(() => first && !cancelled && setData({ upcoming: [], recent: [] }));
    load(true);
    // Cứ 2 phút tải lại; tab ẩn thì bỏ qua, quay lại tab thì tải ngay.
    const timer = setInterval(() => !document.hidden && load(false), 120_000);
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
