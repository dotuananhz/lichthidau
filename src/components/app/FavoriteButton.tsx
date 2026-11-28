import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorites, type FavoriteTeam } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({ team, className }: { team: FavoriteTeam; className?: string }) {
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(team.id);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={cn("size-7 text-muted-foreground/60 hover:text-favorite", fav && "text-favorite", className)}
      aria-pressed={fav}
      aria-label={fav ? `Bỏ ${team.name} khỏi đội yêu thích` : `Thêm ${team.name} vào đội yêu thích`}
      title={fav ? "Bỏ yêu thích" : "Thêm vào đội yêu thích"}
      onClick={(e) => {
        e.preventDefault();
        toggle(team);
      }}
    >
      <Star className={cn("size-4", fav && "fill-current")} />
    </Button>
  );
}
