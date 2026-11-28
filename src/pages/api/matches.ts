import type { APIRoute } from "astro";
import { matchesOnDay } from "../../lib/queries";
import { hasScore, isLive, statusLabel } from "../../lib/status";
import { isValidDay, vnToday } from "../../lib/time";

export const GET: APIRoute = async ({ url }) => {
  const d = url.searchParams.get("d");
  const day = isValidDay(d) ? d : vnToday();
  const rows = await matchesOnDay(day);
  const matches = rows.map((m) => ({
    id: m.id,
    utcDate: m.utc_date,
    competition: m.competition_code,
    home: m.home_score,
    away: m.away_score,
    homeTeam: m.home_name,
    awayTeam: m.away_name,
    status: m.status,
    label: statusLabel(m.status),
    live: isLive(m.status),
    showScore: hasScore(m.status),
  }));
  return Response.json(
    { day, matches },
    // Cache ở CDN 30 giây: nhiều người xem cùng lúc vẫn chỉ đọc D1 vài lần mỗi phút.
    { headers: { "Cache-Control": "public, max-age=30, s-maxage=30" } },
  );
};
