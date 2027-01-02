import { getHomeQueue, isWatchingAnything, type WatchNextItem as WatchNextRow } from "@/lib/watch-next";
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
    minutesLeft: progress.minutesLeft,
  };
}

export default function WatchPage() {
  const { now, other, unstarted } = getHomeQueue();
  return (
    <WatchNextHome
      now={now.map(toQueueItem)}
      other={other.map(toQueueItem)}
      unstarted={unstarted.map(toQueueItem)}
      watchingAnything={isWatchingAnything()}
    />
  );
}
