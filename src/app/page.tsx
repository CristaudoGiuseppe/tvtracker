import { getWatchNextList, splitWatchNext, type WatchNextItem as WatchNextRow } from "@/lib/watch-next";
import { SyncOnMount, type WatchNextItem } from "@/components/watch-next-card";
import { WatchNextHome } from "@/components/watch-next-home";

export const dynamic = "force-dynamic";

function toCardItem({ show, next, lastWatchedAt, progress }: WatchNextRow): WatchNextItem {
  return {
    showId: show.tmdbId,
    showName: show.name,
    backdropPath: show.backdropPath,
    posterPath: show.posterPath,
    next: {
      tmdbId: next.tmdbId,
      seasonNumber: next.seasonNumber,
      episodeNumber: next.episodeNumber,
      name: next.name,
    },
    lastWatchedAt,
    progress,
  };
}

export default function WatchNextPage() {
  const list = getWatchNextList();
  const { watchNow, watchLater } = splitWatchNext(list);

  return (
    <>
      <SyncOnMount />
      <WatchNextHome
        nowItems={watchNow.map(toCardItem)}
        laterItems={watchLater.map(toCardItem)}
      />
    </>
  );
}
