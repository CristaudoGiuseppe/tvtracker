// How much of a show has been seen: one bar per season, side by side. All seasons are
// the same width: drawn to scale, a short one would be a sliver nobody can read. How
// much is left is said in words next to it.
import { seenShare, type SeasonCells } from "@/lib/season-progress";
import { cn } from "./ui";

export function ShowBar({ seasons, className }: { seasons: SeasonCells[]; className?: string }) {
  if (seasons.length === 0) return null;
  return (
    <span aria-hidden="true" className={cn("flex", seasons.length > 12 ? "gap-px" : "gap-[3px]", className)}>
      {seasons.map((s) => (
        <span key={s.seasonNumber} className="min-w-0 flex-1 overflow-hidden rounded-full bg-ink/20">
          <span className="block h-full bg-ink" style={{ width: seenShare(s.cells) }} />
        </span>
      ))}
    </span>
  );
}
