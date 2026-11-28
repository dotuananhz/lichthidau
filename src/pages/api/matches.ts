import type { APIRoute } from "astro";
import { lastSync, matchesOnDay } from "@/lib/queries";
import { isValidDay, vnToday } from "@/lib/time";

// GET /api/matches?d=YYYY-MM-DD → toàn bộ trận trong ngày (giờ VN) và lúc đồng bộ gần nhất.
export const GET: APIRoute = async ({ url }) => {
  const d = url.searchParams.get("d");
  const day = isValidDay(d) ? d : vnToday();
  const [matches, syncedAt] = await Promise.all([matchesOnDay(day), lastSync()]);
  return Response.json(
    { day, syncedAt, matches },
    // Cache 15 giây: nhiều người xem cùng lúc vẫn chỉ đọc D1 vài lần mỗi phút.
    { headers: { "Cache-Control": "public, max-age=15" } },
  );
};
