import { useEffect, useRef, useState } from "react";

/**
 * Polls `url` and returns the latest JSON response, starting from `initial`.
 * `interval(data)` returns the delay in ms until the next poll, or null to pause polling.
 * Polling stops while the tab is hidden and resumes immediately when it becomes visible.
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
        // Transient network error: try again on the next tick.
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

