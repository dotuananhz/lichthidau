import { useCallback, useSyncExternalStore } from "react";

// Favorite teams are stored in localStorage: no account needed, and each
// browser/device keeps its own list.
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
    return EMPTY; // localStorage is blocked (e.g. private browsing).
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
    // Saving failed (quota or privacy mode); the UI keeps working without persistence.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // keeps other tabs in sync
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
