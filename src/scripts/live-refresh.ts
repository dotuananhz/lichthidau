// Mỗi 60 giây hỏi lại /api/matches và cập nhật tỉ số, trạng thái mà không tải lại trang.
interface LiveMatch { id: number; status: string; label: string; live: boolean; home: number | null; away: number | null; showScore: boolean }

export function startLiveRefresh(day: string) {
  const tick = async () => {
    if (document.hidden) return;
    try {
      const res = await fetch(`/api/matches?d=${day}`, { headers: { accept: "application/json" } });
      if (!res.ok) return;
      const { matches } = (await res.json()) as { matches: LiveMatch[] };
      for (const m of matches) {
        const el = document.querySelector<HTMLElement>(`[data-match-id="${m.id}"]`);
        if (!el) continue;
        const status = el.querySelector<HTMLElement>("[data-status]");
        if (status) {
          status.textContent = m.label;
          status.classList.toggle("live", m.live);
        }
        const score = el.querySelector<HTMLElement>("[data-score]");
        if (score) {
          score.replaceChildren(
            ...(m.showScore
              ? [m.home, m.away].map((v) => Object.assign(document.createElement("span"), { textContent: v ?? "-" }))
              : []),
          );
        }
      }
    } catch {
      // Mất mạng tạm thời: lần sau thử lại.
    }
  };
  setInterval(tick, 60_000);
  document.addEventListener("visibilitychange", () => !document.hidden && tick());
}
