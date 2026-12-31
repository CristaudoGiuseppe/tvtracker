"use client";

// Home-page body. Client component so the header's "Sorprendimi" button and
// the "Scelto per te" featured card can share the random-pick state.
import { useState } from "react";
import Link from "next/link";
import { Button, EmptyState, PageHeader } from "./ui";
import { DiceIcon, PlayIcon } from "./icons";
import { WatchNextCard, type WatchNextItem } from "./watch-next-card";

export function WatchNextHome({
  nowItems,
  laterItems,
}: {
  nowItems: WatchNextItem[];
  laterItems: WatchNextItem[];
}) {
  const allItems = [...nowItems, ...laterItems];
  const [pick, setPick] = useState<WatchNextItem | null>(null);

  function roll() {
    // Reroll never repeats the current pick (when there's a choice).
    const pool =
      pick && allItems.length > 1
        ? allItems.filter((i) => i.showId !== pick.showId)
        : allItems;
    if (pool.length === 0) return;
    setPick(pool[Math.floor(Math.random() * pool.length)]);
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Guarda ora"
        subtitle={
          nowItems.length
            ? "Le serie che stai vedendo in questi giorni, pronte al prossimo episodio."
            : "I prossimi episodi da recuperare, in ordine di priorità."
        }
        action={
          allItems.length > 0 ? (
            <Button variant="secondary" onClick={roll}>
              <DiceIcon className="h-4 w-4" />
              Sorprendimi
            </Button>
          ) : undefined
        }
      />

      {pick && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">
              Scelto per te
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={roll}
              disabled={allItems.length < 2}
            >
              <DiceIcon className="h-4 w-4" />
              Un altro
            </Button>
          </div>
          {/* Remount on reroll so the card resets; empty:hidden retires the
              ring if the card removes itself after the last check-in. */}
          <div
            key={pick.showId}
            className="max-w-xl animate-fade-up rounded-2xl ring-2 ring-accent/40 empty:hidden"
          >
            <WatchNextCard item={pick} />
          </div>
        </section>
      )}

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
                <h2 className="text-lg font-bold tracking-tight text-ink">
                  Guarda dopo
                </h2>
                <span className="text-sm tabular-nums text-faint">
                  {laterItems.length}
                </span>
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
