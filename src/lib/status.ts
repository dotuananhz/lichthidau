// Vietnamese labels and helpers for football-data.org match statuses.
export const LIVE_STATUSES = ["IN_PLAY", "PAUSED"];

export function statusLabel(status: string): string {
  switch (status) {
    case "IN_PLAY": return "Đang đá";
    case "PAUSED": return "Nghỉ giữa hiệp";
    case "FINISHED": return "Kết thúc";
    case "AWARDED": return "Xử thắng";
    case "POSTPONED": return "Hoãn";
    case "SUSPENDED": return "Tạm dừng";
    case "CANCELLED": return "Huỷ";
    default: return "";
  }
}

/** True while the match is being played (including half-time). */
export function isLive(status: string) {
  return LIVE_STATUSES.includes(status);
}

/** True when the score is meaningful: live, finished or awarded. */
export function hasScore(status: string) {
  return isLive(status) || status === "FINISHED" || status === "AWARDED";
}
