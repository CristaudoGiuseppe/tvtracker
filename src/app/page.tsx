import { getWatchNextList, isWatchingAnything, splitWatchNext, type WatchNextItem as WatchNextRow } from "@/lib/watch-next";
import { WatchNextHome, type QueueItem } from "@/components/watch-next-home";

export const dynamic = "force-dynamic";

function toQueueItem({ show, next, progress }: WatchNextRow): QueueItem {
  return {
    showId: show.tmdbId,
    name: show.name,
    backdropPath: show.backdropPath,
    posterPath: show.posterPath,
    fallbackRuntime: show.episodeRunTime,
    next: {
      tmdbId: next.tmdbId,
      seasonNumber: next.seasonNumber,
      episodeNumber: next.episodeNumber,
      name: next.name,
      runtime: next.runtime,
    },
    seasons: progress.seasons,
  };
}

export default function WatchPage() {
  const { watchNow, watchLater } = splitWatchNext(getWatchNextList());
  // The queue lists never-watched shows last, so the two groups come from one flag.
  const later = watchLater.map((i) => ({ item: toQueueItem(i), started: i.lastWatchedAt !== null }));

  return (
    <WatchNextHome
      now={watchNow.map(toQueueItem)}
      paused={later.filter((l) => l.started).map((l) => l.item)}
      unstarted={later.filter((l) => !l.started).map((l) => l.item)}
      watchingAnything={isWatchingAnything()}
    />
  );
}
