// 12 giải trong gói Free của football-data.org, xếp theo thứ tự hiển thị.
export const COMPETITIONS = [
  { code: "PL", nameVi: "Ngoại hạng Anh", slug: "ngoai-hang-anh" },
  { code: "CL", nameVi: "Champions League", slug: "champions-league" },
  { code: "PD", nameVi: "La Liga", slug: "la-liga" },
  { code: "SA", nameVi: "Serie A", slug: "serie-a" },
  { code: "BL1", nameVi: "Bundesliga", slug: "bundesliga" },
  { code: "FL1", nameVi: "Ligue 1", slug: "ligue-1" },
  { code: "WC", nameVi: "World Cup", slug: "world-cup" },
  { code: "EC", nameVi: "Euro", slug: "euro" },
  { code: "ELC", nameVi: "Hạng Nhất Anh", slug: "hang-nhat-anh" },
  { code: "DED", nameVi: "Eredivisie", slug: "eredivisie" },
  { code: "PPL", nameVi: "Primeira Liga", slug: "primeira-liga" },
  { code: "BSA", nameVi: "Série A Brazil", slug: "serie-a-brazil" },
] as const;

export type CompetitionCode = (typeof COMPETITIONS)[number]["code"];

export function bySlug(slug: string) {
  return COMPETITIONS.find((c) => c.slug === slug);
}

export function byCode(code: string) {
  return COMPETITIONS.find((c) => c.code === code);
}

/** Thứ tự ưu tiên để sắp xếp giải trên trang chủ. */
export function priority(code: string): number {
  const i = COMPETITIONS.findIndex((c) => c.code === code);
  return i === -1 ? 999 : i;
}
