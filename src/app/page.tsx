import Link from "next/link";
import { getWatchNextList, splitWatchNext, type WatchNextItem as WatchNextRow } from "@/lib/watch-next";
import { Button, EmptyState, PageHeader } from "@/components/ui";
import { PlayIcon } from "@/components/icons";
import {
  SyncOnMount,
  WatchNextCard,
  type WatchNextItem,
} from "@/components/watch-next-card";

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
  const nowItems = watchNow.map(toCardItem);
  const laterItems = watchLater.map(toCardItem);

  return (
    <div className="space-y-8">
      <SyncOnMount />
      <PageHeader
        title="Guarda ora"
        subtitle={
          nowItems.length
            ? "Le serie che stai vedendo in questi giorni, pronte al prossimo episodio."
            : "I prossimi episodi da recuperare, in ordine di priorità."
        }
      />

      {nowItems.length === 0 && laterItems.length === 0 ? (
        <EmptyState
          icon={<PlayIcon />}
          title="Nessun episodio in coda"
          description="Quando segui una serie e resta un episodio da vedere, comparirà qui — pronto con un tocco."
          action={
            <Link href="/explore">
              <Button>Esplora le serie</Button>
            </Link>
          }
        />
      ) : (
        <>
          {nowItems.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {nowItems.map((item) => (
                <WatchNextCard key={item.showId} item={item} />
              ))}
            </div>
          )}

          {laterItems.length > 0 && (
            <section className="space-y-5 pt-4">
              <div className="flex items-baseline gap-3">
                <h2 className="text-lg font-bold tracking-tight text-ink">Guarda dopo</h2>
                <span className="text-sm tabular-nums text-faint">{laterItems.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {laterItems.map((item) => (
                  <WatchNextCard key={item.showId} item={item} variant="compact" />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
