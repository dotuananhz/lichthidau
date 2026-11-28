import { cn } from "@/lib/utils";

export function TeamCrest({ src, className }: { src: string | null; className?: string }) {
  if (!src) return <span className={cn("bg-muted inline-block size-5 shrink-0 rounded-full", className)} />;
  return <img src={src} alt="" loading="lazy" className={cn("size-5 shrink-0 object-contain", className)} />;
}
