// Tracked competitions, in display order.
// The football-data.org free tier covers 12 competitions; we follow the top five European leagues,
// the Champions League, the Euros and the World Cup. Europa League, Conference League, Copa
// Libertadores and Copa América are not in the free tier. To track another free-tier competition
// (ELC, DED, PPL, BSA), add one line here.
export const COMPETITIONS = [
  { code: "PL", nameVi: "Ngoại hạng Anh", slug: "ngoai-hang-anh" },
  { code: "PD", nameVi: "La Liga", slug: "la-liga" },
  { code: "SA", nameVi: "Serie A", slug: "serie-a" },
  { code: "BL1", nameVi: "Bundesliga", slug: "bundesliga" },
  { code: "FL1", nameVi: "Ligue 1", slug: "ligue-1" },
  { code: "CL", nameVi: "Champions League", slug: "champions-league" },
  { code: "EC", nameVi: "Euro", slug: "euro" },
  { code: "WC", nameVi: "World Cup", slug: "world-cup" },
] as const;

export type CompetitionCode = (typeof COMPETITIONS)[number]["code"];

export function bySlug(slug: string) {
  return COMPETITIONS.find((c) => c.slug === slug);
}

export function byCode(code: string) {
  return COMPETITIONS.find((c) => c.code === code);
}

/** Sort key for ordering competitions on the home page. */
export function priority(code: string): number {
  const i = COMPETITIONS.findIndex((c) => c.code === code);
  return i === -1 ? 999 : i;
}

const TRACKED = new Set<string>(COMPETITIONS.map((c) => c.code));
export function isTracked(code: string) {
  return TRACKED.has(code);
}
