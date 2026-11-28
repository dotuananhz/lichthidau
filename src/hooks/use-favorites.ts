import { useCallback, useSyncExternalStore } from "react";

// Đội yêu thích lưu trong localStorage của trình duyệt: không cần đăng nhập,
// mỗi thiết bị/trình duyệt có danh sách riêng.
export interface FavoriteTeam {
  id: number;
  name: string;
  crest: string | null;
}

const KEY = "xemgihomnay:favorites";
const EVENT = "xemgihomnay:favorites-changed";
const EMPTY: FavoriteTeam[] = [];

let cacheRaw: string | null = null;
let cacheValue: FavoriteTeam[] = EMPTY;

function read(): FavoriteTeam[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY; // Trình duyệt chặn localStorage (chế độ riêng tư...).
  }
  if (raw === cacheRaw) return cacheValue;
  cacheRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cacheValue = Array.isArray(parsed) ? parsed.filter((t) => typeof t?.id === "number") : EMPTY;
  } catch {
    cacheValue = EMPTY;
  }
  return cacheValue;
}

function write(list: FavoriteTeam[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Không lưu được thì bỏ qua, giao diện vẫn chạy.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // đồng bộ giữa các tab
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, read, () => EMPTY);

  const isFavorite = useCallback((id: number | null | undefined) => id != null && favorites.some((t) => t.id === id), [favorites]);

  const toggle = useCallback((team: FavoriteTeam) => {
    const current = read();
    write(current.some((t) => t.id === team.id) ? current.filter((t) => t.id !== team.id) : [...current, team]);
  }, []);

  return { favorites, isFavorite, toggle };
}
