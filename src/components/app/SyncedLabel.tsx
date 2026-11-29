import { cn } from "@/lib/utils";
import { formatSyncedAt, useSyncedAt } from "./synced-at";

interface SyncedLabelProps {
  initial: string | null;
  className?: string;
}

/** "Cập nhật lúc HH:mm" label for the header; follows DayView's auto-refresh. */
export default function SyncedLabel({ initial, className }: SyncedLabelProps) {
  const time = formatSyncedAt(useSyncedAt(initial));
  if (!time) return null;
  return <span className={cn("text-muted-foreground text-xs", className)}>Cập nhật lúc {time}</span>;
}
