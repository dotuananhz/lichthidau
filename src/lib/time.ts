// Vietnam is UTC+7 all year round (no daylight saving time), so a fixed offset is safe.
export const VN_TZ = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in Vietnam time, as YYYY-MM-DD. */
export function vnToday(now: Date = new Date()): string {
  return new Date(now.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Adds (or subtracts) whole days to a YYYY-MM-DD string. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** The UTC range [start, end) covering one calendar day in Vietnam time. */
export function vnDayRangeUtc(day: string): { start: string; end: string } {
  const startMs = Date.parse(`${day}T00:00:00Z`) - VN_OFFSET_MS;
  return {
    start: new Date(startMs).toISOString(),
    end: new Date(startMs + DAY_MS).toISOString(),
  };
}

/** A UTC date as YYYY-MM-DD (football-data.org filters dateFrom/dateTo in UTC). */
export function utcDay(now: Date = new Date(), offsetDays = 0): string {
  return new Date(now.getTime() + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

/** True for a well-formed YYYY-MM-DD string that is a real date. */
export function isValidDay(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: VN_TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const dateFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

/** Kickoff time in Vietnam time, e.g. "21:30". */
export function formatKickoff(utcIso: string): string {
  return timeFmt.format(new Date(utcIso));
}

/** Long Vietnamese date for a YYYY-MM-DD day, e.g. "Chủ Nhật, 29/11/2026". */
export function formatDay(day: string): string {
  return dateFmt.format(new Date(`${day}T00:00:00Z`));
}
