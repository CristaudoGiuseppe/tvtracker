"use client";

import { countdownIt, formatDateIt, formatRuntime } from "@/lib/format";
import type { DetailEpisode } from "@/lib/watch-next";
import { RepeatIcon } from "./icons";
import { CheckRing, IconButton, cn } from "./ui";

/** `onRewatch` marks a row of the "seen" list: quieter, and it can be seen again. */
export function EpisodeRow({
  episode,
  today,
  onToggle,
  onRewatch,
}: {
  episode: DetailEpisode;
  today: string;
  onToggle?: () => void;
  onRewatch?: () => void;
}) {
  const { episodeNumber, airDate, watched, watchCount } = episode;
  const aired = airDate !== null && airDate <= today;
  const facts = [
    !aired && !watched && (airDate ? countdownIt(airDate) : "data da definire"),
    formatDateIt(airDate),
    formatRuntime(episode.runtime),
    watchCount > 1 && `visto ${watchCount} volte`,
  ].filter(Boolean);

  return (
    <li className="flex min-h-[4.5rem] items-center gap-3 py-2">
      <span className="min-w-[2ch] shrink-0 text-right text-muted">{episodeNumber}</span>
      {episode.stillPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://image.tmdb.org/t/p/w300${episode.stillPath}`}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn(
            "h-[54px] w-24 shrink-0 rounded-sm bg-raised object-cover",
            // Two controls and a picture leave no room for the name on a phone
            onRewatch ? "hidden @md:block" : "hidden @xs:block",
          )}
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="snug line-clamp-2 font-bold leading-5">{episode.name || `Episodio ${episodeNumber}`}</p>
        <p className="text-sm text-muted">{facts.join(", ")}</p>
      </div>
      <div className="flex shrink-0">
        {onRewatch && (
          <IconButton label="Segna un’altra visione" onClick={onRewatch} className="text-muted hover:text-ink">
            <RepeatIcon className="size-5" />
          </IconButton>
        )}
        {onToggle && (aired || watched) && (
          <CheckRing
            checked={watched}
            onToggle={onToggle}
            label={`Episodio ${episodeNumber} visto`}
          />
        )}
      </div>
    </li>
  );
}
