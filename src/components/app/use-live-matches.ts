import { useEffect, useState } from "react";
import type { MatchRow } from "@/lib/queries";

interface LivePatch { id: number; status: string; home: number | null; away: number | null }

/** Mỗi 60 giây hỏi /api/matches và cập nhật tỉ số, trạng thái các trận trong ngày. */
export function useLiveMatches(initial: MatchRow[], day: string, enabled: boolean) {
  const [matches, setMatches] = useState(initial);
  useEffect(() => {
    if (!enabled) return;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/matches?d=${day}`);
        if (!res.ok) return;
        const { matches: patches } = (await res.json()) as { matches: LivePatch[] };
        const byId = new Map(patches.map((p) => [p.id, p]));
        setMatches((prev) =>
          prev.map((m) => {
            const p = byId.get(m.id);
            return p ? { ...m, status: p.status, home_score: p.home, away_score: p.away } : m;
          }),
        );
      } catch {
        // Mất mạng tạm thời: lần sau thử lại.
      }
    };
    const timer = setInterval(tick, 60_000);
    const onVisible = () => !document.hidden && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [day, enabled]);
  return matches;
}
