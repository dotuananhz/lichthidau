import type { APIRoute } from "astro";
import { byCode } from "@/lib/competitions";
import { competitionMatches, standings } from "@/lib/queries";

// GET /api/competition/PL → upcoming matches, recent results and standings of one competition.
export const GET: APIRoute = async ({ params }) => {
  const comp = byCode(params.code ?? "");
  if (!comp) return Response.json({ error: "Unknown competition" }, { status: 404 });
  const [upcoming, results, table] = await Promise.all([
    competitionMatches(comp.code, "next", 20),
    competitionMatches(comp.code, "past", 10),
    standings(comp.code),
  ]);
  return Response.json(
    { upcoming, results, standings: table },
    { headers: { "Cache-Control": "public, max-age=15" } },
  );
};
