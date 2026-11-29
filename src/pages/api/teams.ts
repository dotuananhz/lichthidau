import type { APIRoute } from "astro";
import { teamsMatches } from "@/lib/queries";

// GET /api/teams?ids=57,61 → upcoming matches and recent results for up to 20 teams.
export const GET: APIRoute = async ({ url }) => {
  const ids = (url.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 20);
  const data = await teamsMatches(ids);
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=15" } });
};
