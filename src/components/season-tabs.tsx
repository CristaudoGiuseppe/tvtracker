"use client";

// The box set, large: each box is a season, as wide as its episode count, and
// picks the episodes listed below it.
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { seasonCells, seasonProgress } from "@/lib/season-progress";
import type { DetailEpisode, DetailSeason } from "@/lib/watch-next";
import { EpisodeRow } from "./episode-row";
import { MoreIcon } from "./icons";
import { SeasonFill, runsOf } from "./season-strip";
import { ConfirmSheet, Sheet } from "./sheet";
import { Button, IconButton, cn } from "./ui";

export type EpisodeActions = {
  toggle: (episode: DetailEpisode) => void;
  rewatch: (episode: DetailEpisode) => void;
  /** Marks every aired episode of a season, or of the whole show when null. */
  markAll: (seasonNumber: number | null) => void;
};

const seasonName = (n: number) => (n === 0 ? "Speciali" : `Stagione ${n}`);

function seasonSummary(season: DetailSeason, today: string, inLibrary: boolean) {
  const total = season.episodes.length;
  if (!inLibrary) return total === 1 ? "1 episodio" : `${total} episodi`;
  const { airedCount, watchedCount } = seasonProgress(season.episodes, today);
  if (airedCount === 0) return "non ancora uscita";
  const cells = cellsOf(season, today);
  const skipped = cells.indexOf("m");
  if (airedCount - watchedCount === 1 && cells.lastIndexOf("s") > skipped) return "un episodio saltato";
  return `${watchedCount} ${watchedCount === 1 ? "visto" : "visti"} su ${airedCount}`;
}

/** seasonCells() skips season 0, so every season goes through it as if it were the first. */
function cellsOf(season: DetailSeason, today: string) {
  return seasonCells(season.episodes.map((e) => ({ ...e, seasonNumber: 1 })), today)[0].cells;
}

export function SeasonTabs({
  seasons,
  selected,
  onSelect,
  next,
  missingCount,
  today,
  actions,
}: {
  seasons: DetailSeason[];
  selected: number;
  onSelect: (seasonNumber: number) => void;
  /** The next episode, marked in pink. Null when nothing is missing. */
  next: DetailEpisode | null;
  /** Aired regular episodes still to see, in the whole show. */
  missingCount: number;
  today: string;
  /** Null when the show is not in the library: nothing can be marked. */
  actions: EpisodeActions | null;
}) {
  const panelId = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const season = seasons.find((s) => s.seasonNumber === selected) ?? seasons[0];

  // Arrow keys move the selection, as in any tab list
  function onKeyDown(e: KeyboardEvent, i: number) {
    let to = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (i + 1) % seasons.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (i - 1 + seasons.length) % seasons.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = seasons.length - 1;
    else return;
    e.preventDefault();
    onSelect(seasons[to].seasonNumber);
    tabs.current[to]?.focus();
  }

  return (
    <section aria-label="Episodi">
      <div role="tablist" aria-label="Stagioni" className="flex flex-wrap gap-1.5">
        {seasons.map((s, i) => (
          <SeasonBox
            key={s.seasonNumber}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            label={s.seasonNumber === 0 ? "Speciali" : String(s.seasonNumber)}
            name={`${seasonName(s.seasonNumber)}, ${seasonSummary(s, today, actions !== null)}`}
            cells={cellsOf(s, today)}
            nextIndex={next?.seasonNumber === s.seasonNumber ? s.episodes.indexOf(next) : -1}
            selected={s === season}
            panelId={panelId}
            onSelect={() => onSelect(s.seasonNumber)}
            onKeyDown={(e) => onKeyDown(e, i)}
          />
        ))}
      </div>

      <div id={panelId} role="tabpanel" aria-label={seasonName(season.seasonNumber)} className="mt-4">
        <div className="flex min-h-11 items-center gap-2">
          <h2 className="text-lg font-bold">{seasonName(season.seasonNumber)}</h2>
          <p className="flex-1 text-sm text-muted">{seasonSummary(season, today, actions !== null)}</p>
          {actions && <MarkMenu season={season} missingCount={missingCount} today={today} onMark={actions.markAll} />}
        </div>
        <Episodes key={season.seasonNumber} episodes={season.episodes} today={today} actions={actions} />
      </div>
    </section>
  );
}

function SeasonBox({
  ref,
  label,
  name,
  cells,
  nextIndex,
  selected,
  panelId,
  onSelect,
  onKeyDown,
}: {
  ref: (el: HTMLButtonElement | null) => void;
  label: string;
  name: string;
  cells: string;
  nextIndex: number;
  selected: boolean;
  panelId: string;
  onSelect: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}) {
  const n = cells.length;
  const pct = (episodes: number) => `${(episodes / n) * 100}%`;
  // The number is drawn twice: ink everywhere, canvas only where the box is filled
  const seenOnly = runsOf(cells)
    .map((r) => `${r.kind === "s" ? "#000" : "transparent"} ${pct(r.start)} ${pct(r.start + r.length)}`)
    .join(", ");
  // The number sits in the corner, or just after the pink mark when that is in the way
  const nextLeft = (nextIndex / n) * Math.max(44, 2 * n);
  const collides = nextLeft > 2 && nextLeft < 8 + label.length * 9;
  const number = {
    className: "pr-1 pt-1 text-sm font-bold",
    style: { paddingLeft: collides ? `calc(${pct(nextIndex)} + 7px)` : 7 },
  };

  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={panelId}
      aria-label={name}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        "relative h-11 min-w-fit overflow-hidden rounded-sm bg-ink/10 text-left [--episode:2px] @2xl:[--episode:3px]",
        selected && "outline-2 outline-offset-2 outline-ink",
      )}
      style={{ width: `clamp(44px, calc(var(--episode) * ${n}), 100%)` }}
    >
      <SeasonFill cells={cells} />
      {nextIndex >= 0 && (
        <span
          className="absolute inset-y-0 w-1 bg-accent"
          style={{ left: pct(nextIndex) }}
        />
      )}
      <span className={cn("relative block h-full", number.className)} style={number.style}>
        {label}
      </span>
      <span
        aria-hidden="true"
        className={cn("absolute inset-0 text-canvas", number.className)}
        style={{ ...number.style, maskImage: `linear-gradient(90deg, ${seenOnly})` }}
      >
        {label}
      </span>
    </button>
  );
}

function Episodes({
  episodes,
  today,
  actions,
}: {
  episodes: DetailEpisode[];
  today: string;
  actions: EpisodeActions | null;
}) {
  // Fixed when the season opens: a row just checked stays under the finger.
  const [seenAtOpen] = useState(() => new Set(episodes.filter((e) => e.watched).map((e) => e.tmdbId)));
  const [showSeen, setShowSeen] = useState(false);

  const isAired = (e: DetailEpisode) => e.airDate !== null && e.airDate <= today;
  const open = episodes.filter((e) => !seenAtOpen.has(e.tmdbId));
  const todo = [...open.filter(isAired), ...open.filter((e) => !isAired(e))];
  const seen = episodes.filter((e) => seenAtOpen.has(e.tmdbId));
  const seenLabel = seen.length === 1 ? "l’episodio visto" : `i ${seen.length} visti`;

  return (
    <>
      <ul>
        {todo.map((e) => (
          <EpisodeRow key={e.tmdbId} episode={e} today={today} onToggle={actions ? () => actions.toggle(e) : undefined} />
        ))}
      </ul>
      {actions && seen.length > 0 && (
        <>
          <Button variant="secondary" className="mt-2 w-full" aria-expanded={showSeen} onClick={() => setShowSeen(!showSeen)}>
            {showSeen ? "Nascondi" : "Mostra"} {seenLabel}
          </Button>
          {showSeen && (
            <ul className="mt-2">
              {seen.map((e) => (
                <EpisodeRow
                  key={e.tmdbId}
                  episode={e}
                  today={today}
                  onToggle={() => actions.toggle(e)}
                  onRewatch={() => actions.rewatch(e)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

const question = (n: number) => (n === 1 ? "Segnare 1 episodio come visto?" : `Segnare ${n} episodi come visti?`);

/** Bulk marking is out of the way and always asks, naming what it will do. */
function MarkMenu({
  season,
  missingCount,
  today,
  onMark,
}: {
  season: DetailSeason;
  missingCount: number;
  today: string;
  onMark: EpisodeActions["markAll"];
}) {
  const [sheet, setSheet] = useState<"menu" | "season" | "show" | null>(null);
  // A dialog reports its closing late: it must not close the one opened after it.
  const close = (which: typeof sheet) => () => setSheet((cur) => (cur === which ? null : cur));

  const { airedCount, watchedCount } = seasonProgress(season.episodes, today);
  const inSeason = airedCount - watchedCount;
  const special = season.seasonNumber === 0;
  if (inSeason + missingCount === 0) return null;

  return (
    <>
      <IconButton label="Segna più episodi" aria-haspopup="dialog" onClick={() => setSheet("menu")} className="-mr-2.5">
        <MoreIcon className="size-6" />
      </IconButton>
      <Sheet open={sheet === "menu"} onClose={close("menu")} title="Segna più episodi">
        <div className="grid gap-3 pt-2">
          {inSeason > 0 && (
            <Button variant="secondary" onClick={() => setSheet("season")}>
              {special ? "Segna gli speciali come visti" : `Segna la stagione ${season.seasonNumber} come vista`}
            </Button>
          )}
          {missingCount > 0 && (
            <Button variant="secondary" onClick={() => setSheet("show")}>
              Segna tutta la serie come vista
            </Button>
          )}
        </div>
      </Sheet>
      <ConfirmSheet
        open={sheet === "season"}
        onClose={close("season")}
        title={question(inSeason)}
        body={`${special ? "Gli speciali già usciti" : `Quelli già usciti della stagione ${season.seasonNumber}`} che non hai ancora visto. Non si può annullare.`}
        confirmLabel="Segna"
        onConfirm={() => onMark(season.seasonNumber)}
      />
      <ConfirmSheet
        open={sheet === "show"}
        onClose={close("show")}
        title={question(missingCount)}
        body="La serie passa anche a Finite. Non si può annullare."
        confirmLabel="Segna"
        onConfirm={() => onMark(null)}
      />
    </>
  );
}
