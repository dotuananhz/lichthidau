// Giờ Việt Nam là UTC+7 quanh năm (không có giờ mùa hè), nên tính lệch cố định là an toàn.
export const VN_TZ = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Ngày hiện tại theo giờ VN, dạng YYYY-MM-DD. */
export function vnToday(now: Date = new Date()): string {
  return new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Cộng/trừ số ngày cho chuỗi YYYY-MM-DD. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Khoảng thời gian UTC [start, end) ứng với một ngày theo giờ VN. */
export function vnDayRangeUtc(day: string): { start: string; end: string } {
  const startMs = Date.parse(`${day}T00:00:00Z`) - VN_OFFSET_MS;
  return {
    start: new Date(startMs).toISOString(),
    end: new Date(startMs + DAY_MS).toISOString(),
  };
}

/** Ngày theo UTC, dạng YYYY-MM-DD (football-data.org lọc dateFrom/dateTo theo UTC). */
export function utcDay(now: Date = new Date(), offsetDays = 0): string {
  return new Date(now.getTime() + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

export function isValidDay(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: VN_TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

/** "21:30" theo giờ VN. */
export function formatKickoff(utcIso: string): string {
  return timeFmt.format(new Date(utcIso));
}

/** "Chủ Nhật, 29/11/2026" cho một ngày YYYY-MM-DD. */
export function formatDay(day: string): string {
  return dateFmt.format(new Date(`${day}T00:00:00Z`));
}
