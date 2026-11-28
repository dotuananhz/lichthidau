// Các giải đang theo dõi, xếp theo thứ tự hiển thị.
// Gói Free của football-data.org có 12 giải; ở đây lấy 5 giải VĐQG lớn, cúp châu Âu và World Cup.
// Europa League, Conference League, Copa Libertadores, Copa América không có trong gói Free.
// Muốn thêm giải khác trong gói (ELC, DED, PPL, BSA) chỉ cần thêm một dòng.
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

/** Thứ tự ưu tiên để sắp xếp giải trên trang chủ. */
export function priority(code: string): number {
  const i = COMPETITIONS.findIndex((c) => c.code === code);
  return i === -1 ? 999 : i;
}

const TRACKED = new Set<string>(COMPETITIONS.map((c) => c.code));
export function isTracked(code: string) {
  return TRACKED.has(code);
}
