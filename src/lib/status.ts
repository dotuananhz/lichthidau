// Nhãn tiếng Việt cho trạng thái trận của football-data.org.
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

export function isLive(status: string) {
  return LIVE_STATUSES.includes(status);
}

export function hasScore(status: string) {
  return isLive(status) || status === "FINISHED" || status === "AWARDED";
}
