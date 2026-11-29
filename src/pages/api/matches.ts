import type { APIRoute } from "astro";
import { lastSync, matchesOnDay } from "@/lib/queries";
import { isValidDay, vnToday } from "@/lib/time";

// GET /api/matches?d=YYYY-MM-DD → all matches on that day (Vietnam time) and the last sync time.
export const GET: APIRoute = async ({ url }) => {
  const d = url.searchParams.get("d");
  const day = isValidDay(d) ? d : vnToday();
  const [matches, syncedAt] = await Promise.all([matchesOnDay(day), lastSync()]);
  return Response.json(
    { day, syncedAt, matches },
    // A 15-second cache keeps D1 reads to a few per minute however many people are watching.
    { headers: { "Cache-Control": "public, max-age=15" } },
  );
};
