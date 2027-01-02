// The box set in one line: each season is a box as wide as its episode count.
// Solid = seen, hollow = missing, baseline = not aired. `markNext` adds the pink
// mark on the next episode: for the one show a screen is about, not for lists.
// Pure CSS layout: seasons ask for 5px per episode and shrink together, so
// lengths stay comparable until a show is too long to fit.
import { firstMissing, type SeasonCells } from "@/lib/season-progress";
import { cn } from "./ui";

const PX_PER_EPISODE = 5;

export type Run = { kind: "s" | "m" | "u"; start: number; length: number };

export function runsOf(cells: string): Run[] {
  return [...cells.matchAll(/s+|m+|u+/g)].map((m) => ({
    kind: m[0][0] as Run["kind"],
    start: m.index,
    length: m[0].length,
  }));
}

/** The runs of one season, filling a positioned parent. */
export function SeasonFill({ cells, rounded }: { cells: string; rounded?: string }) {
  return runsOf(cells).map((r) => (
    <span
      key={r.start}
      className={cn(
        "absolute inset-y-0",
        rounded,
        r.kind === "s" && "bg-ink",
        r.kind === "m" && "border border-edge",
        r.kind === "u" && "border-b border-edge",
      )}
      style={{
        left: `${(r.start / cells.length) * 100}%`,
        // A lone skipped episode in a long season must stay visible.
        width: `max(2px, ${(r.length / cells.length) * 100}%)`,
      }}
    />
  ));
}

export function SeasonStrip({
  seasons,
  markNext = false,
  className,
}: {
  seasons: SeasonCells[];
  markNext?: boolean;
  className?: string;
}) {
  if (seasons.length === 0) return null;
  const next = markNext ? firstMissing(seasons) : null;
  return (
    <span aria-hidden="true" className={cn("flex h-[18px] items-center gap-[2px]", className)}>
      {seasons.map((s) => (
        <span
          key={s.seasonNumber}
          className="relative h-3 min-w-[2px]"
          style={{ flex: `0 1 ${s.cells.length * PX_PER_EPISODE}px` }}
        >
          <SeasonFill cells={s.cells} rounded="rounded-[1.5px]" />
          {next?.seasonNumber === s.seasonNumber && (
            <span
              className="absolute -inset-y-[3px] w-[3px] rounded-[1.5px] bg-accent"
              style={{ left: `${(next.index / s.cells.length) * 100}%` }}
            />
          )}
        </span>
      ))}
    </span>
  );
}
