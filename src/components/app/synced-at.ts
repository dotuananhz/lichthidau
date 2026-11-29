import { useEffect, useState } from "react";

/**
 * Shares the "last synced" timestamp between islands. DayView owns the value (it polls the
 * API); the header label lives in a separate island, so the value travels as a window event.
 */
const SYNCED_AT_EVENT = "xemgihomnay:synced-at";

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
});

/** Formats an ISO timestamp as "HH:mm" in Vietnam time, or null when there is none. */
export function formatSyncedAt(iso: string | null): string | null {
  return iso ? timeFormat.format(new Date(iso)) : null;
}

/** Announces a new sync timestamp to every listening island. */
export function usePublishSyncedAt(syncedAt: string | null): void {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent<string | null>(SYNCED_AT_EVENT, { detail: syncedAt }));
  }, [syncedAt]);
}

/** Returns the latest sync timestamp, starting from the server-rendered value. */
export function useSyncedAt(initial: string | null): string | null {
  const [syncedAt, setSyncedAt] = useState(initial);
  useEffect(() => {
    const onChange = (event: Event) => setSyncedAt((event as CustomEvent<string | null>).detail);
    window.addEventListener(SYNCED_AT_EVENT, onChange);
    return () => window.removeEventListener(SYNCED_AT_EVENT, onChange);
  }, []);
  return syncedAt;
}
