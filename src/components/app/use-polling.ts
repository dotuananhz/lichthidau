import { useEffect, useRef, useState } from "react";

/**
 * Hỏi lại `url` định kỳ và trả về dữ liệu mới nhất.
 * `interval(data)` trả số mili giây tới lần hỏi sau, hoặc null để tạm dừng.
 * Tab bị ẩn thì không hỏi; khi quay lại tab sẽ hỏi ngay.
 */
export function usePolling<T>(url: string, initial: T, interval: (data: T) => number | null): T {
  const [data, setData] = useState(initial);
  const dataRef = useRef(data);
  const intervalRef = useRef(interval);
  intervalRef.current = interval;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const schedule = () => {
      clearTimeout(timer);
      const ms = intervalRef.current(dataRef.current);
      if (!stopped && ms != null && !document.hidden) timer = setTimeout(tick, ms);
    };
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const next = (await res.json()) as T;
          if (stopped) return;
          dataRef.current = next;
          setData(next);
        }
      } catch {
        // Mất mạng tạm thời: lần sau thử lại.
      }
      schedule();
    };
    const onVisible = () => {
      if (document.hidden) clearTimeout(timer);
      else if (intervalRef.current(dataRef.current) != null) tick();
    };

    document.addEventListener("visibilitychange", onVisible);
    schedule();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url]);

  return data;
}

/** Giờ:phút theo giờ Việt Nam, ví dụ "01:20". */
export function formatSyncedAt(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
