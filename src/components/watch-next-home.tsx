"use client";

// Guarda: one next episode, a few more shows, then the page ends.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArtPage } from "./art";
import { celebrate } from "./confetti";
import { ChartIcon, CheckIcon, ChevronRightIcon, DiceIcon, SlidersIcon } from "./icons";
import { SeasonStrip } from "./season-strip";
import { dismissUndo, toast } from "./toast";
import { BigFact, Button, CheckRing, EmptyState, IconButton, OVER_ART, Page, PageTitle, Thumb, buttonClass, cn } from "./ui";
import { formatRuntime } from "@/lib/format";
import { hold, send } from "@/lib/client";
import { countCells, type SeasonCells } from "@/lib/season-progress";

type QueueEpisode = {
  tmdbId: number;
  seasonNumber: number;
  episodeNumber: number;
  name: string | null;
  runtime: number | null;
};

export type QueueItem = {
  showId: number;
  name: string;
  backdropPath: string | null;
  posterPath: string | null;
  fallbackRuntime: number | null;
  next: QueueEpisode;
  seasons: SeasonCells[];
};

/** The next episode in the hero, plus four rows. */
const SHOWN = 5;

const code = (e: QueueEpisode) => `S${e.seasonNumber} E${e.episodeNumber}`;

/** Refreshes metadata in the background; the endpoint throttles itself. */
function useSyncOnMount() {
  useEffect(() => {
    send("/api/sync", "POST").catch(() => {});
  }, []);
}

export function WatchNextHome({
  now,
  paused,
  unstarted,
  watchingAnything,
}: {
  now: QueueItem[];
  paused: QueueItem[];
  unstarted: QueueItem[];
  watchingAnything: boolean;
}) {
  useSyncOnMount();
  const router = useRouter();

  // The order is fixed for the visit: a check-in advances a show in place. `null` =
  // caught up: the show leaves, and the next one in the queue joins at the end.
  const [items, setItems] = useState<Map<number, QueueItem | null>>(
    () => new Map([...now, ...paused, ...unstarted].map((i) => [i.showId, i])),
  );
  const [order, setOrder] = useState(() => [...items.keys()]);
  const busy = useRef(new Set<number>());

  const queue = order.map((id) => items.get(id)).filter((i): i is QueueItem => i != null);
  const [hero, ...rows] = queue.slice(0, SHOWN);

  function put(item: QueueItem, value: QueueItem | null) {
    setItems((cur) => new Map(cur).set(item.showId, value));
  }

  async function checkIn(item: QueueItem) {
    if (busy.current.has(item.showId)) return;
    busy.current.add(item.showId);
    dismissUndo();
    try {
      const data = await hold(
        send<{ next: QueueEpisode | null; progress: { seasons: SeasonCells[] } }>("/api/checkin", "POST", {
          episodeId: item.next.tmdbId,
        }),
      );
      put(item, data.next && { ...item, next: data.next, seasons: data.progress.seasons });
      if (!data.next) celebrate();
      toast(data.next ? `${item.name}, ${code(item.next)} visto.` : `${item.name}: ora sei in pari.`, {
        action: { label: "Annulla", onClick: () => undo(item) },
      });
      router.refresh();
    } catch {
      toast("Non sono riuscito a segnarlo. Riprova.", { variant: "error" });
    } finally {
      busy.current.delete(item.showId);
    }
  }

  async function undo(item: QueueItem) {
    busy.current.add(item.showId);
    try {
      await send("/api/checkin", "DELETE", { episodeId: item.next.tmdbId });
      put(item, item);
      router.refresh();
    } catch {
      toast("Non sono riuscito ad annullare. Riprova.", { variant: "error" });
    } finally {
      busy.current.delete(item.showId);
    }
  }

  /** Puts a random show from the whole queue in the hero; the old hero becomes the first row. */
  function surprise() {
    const pool = queue.slice(1);
    const pick = pool[Math.floor(Math.random() * pool.length)].showId;
    setOrder((cur) => [pick, ...cur.filter((id) => id !== pick)]);
    window.scrollTo(0, 0);
  }

  if (!hero) {
    return (
      <Page>
        <PageTitle title="Guarda" />
        <EmptyState
          title={watchingAnything ? "Sei in pari con tutto" : "Nessun episodio da vedere"}
          description={
            watchingAnything
              ? "Hai visto tutti gli episodi usciti. In Uscite trovi quando arrivano i prossimi."
              : "Aggiungi una serie: il prossimo episodio comparirà qui, da segnare con un tocco."
          }
          action={
            <Link href={watchingAnything ? "/upcoming" : "/explore"} className={buttonClass("primary")}>
              {watchingAnything ? "Vai a Uscite" : "Cerca una serie"}
            </Link>
          }
        />
        <More />
      </Page>
    );
  }

  const left = countCells(hero.seasons, "m");
  const runtime = formatRuntime(hero.next.runtime ?? hero.fallbackRuntime);

  return (
    <ArtPage backdropPath={hero.backdropPath} posterPath={hero.posterPath}>
      {queue.length > 1 && (
        <IconButton
          label="Sorprendimi"
          onClick={surprise}
          className={cn("absolute right-4 top-4 lg:right-10 lg:top-6", OVER_ART)}
        >
          <DiceIcon className="size-6" />
        </IconButton>
      )}

      <Page className="grid gap-y-4 pt-0! lg:grid-cols-2 lg:gap-x-16">
        <section aria-label="Prossimo episodio" className="min-w-0">
          {/* Remount per episode so the new one fades in */}
          <div key={hero.next.tmdbId} className="animate-fade">
            <h1 className="snug text-xl font-bold">
              <Link href={`/show/${hero.showId}`} className="flex min-h-11 items-end rounded-sm">
                <span className="line-clamp-2">{hero.name}</span>
              </Link>
            </h1>
            <BigFact
              className="mt-1"
              parts={[
                { value: hero.next.seasonNumber, unit: "S", lead: true },
                { value: hero.next.episodeNumber, unit: "E", lead: true },
              ]}
            />
            <p className="mt-1 line-clamp-2">{hero.next.name || `Episodio ${hero.next.episodeNumber}`}</p>
          </div>
          <SeasonStrip seasons={hero.seasons} markNext className="mt-2" />
          <p className="mt-1 text-sm text-muted">
            {[runtime, left === 1 ? "è l’ultimo che ti manca" : `ne mancano ${left}`].filter(Boolean).join(", ")}
          </p>
          <Button variant="accent" size="lg" className="mt-4 w-full" onClick={() => checkIn(hero)}>
            <CheckIcon className="size-5" strokeWidth={2.25} />
            Segna come visto
          </Button>
        </section>

        {/* From lg the rows start below the artwork: small grey text never sits on it */}
        <div className="min-w-0 lg:pt-32">
          {rows.length > 0 && (
            <ul aria-label="Altre serie che stai guardando">
              {rows.map((item) => (
                <li key={item.showId} className="flex min-h-[4.5rem] items-center gap-3">
                  <Link href={`/show/${item.showId}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1">
                    <Thumb path={item.posterPath} />
                    <span className="min-w-0">
                      <span className="snug block truncate font-bold">{item.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {code(item.next)}
                        {item.next.name && `, ${item.next.name}`}
                      </span>
                    </span>
                  </Link>
                  <CheckRing
                    onToggle={() => checkIn(item)}
                    label={`Segna ${item.name} ${code(item.next)} come visto`}
                  />
                </li>
              ))}
            </ul>
          )}

          {(paused.length > 0 || unstarted.length > 0) && (
            <section className="mt-8">
              <h2 className="text-lg font-bold">Riprendi</h2>
              <Group title="Lasciate a metà" items={paused} href="/shows?status=watching" />
              <Group title="Mai iniziate" items={unstarted} href="/shows?status=to_start" />
            </section>
          )}
          <More />
        </div>
      </Page>
    </ArtPage>
  );
}

function Group({ title, items, href }: { title: string; items: QueueItem[]; href: string }) {
  if (items.length === 0) return null;
  return (
    <Link href={href} className="flex min-h-[4.5rem] items-center gap-3 rounded-md">
      <span className="flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{items.length} serie</span>
      </span>
      <span aria-hidden="true" className="flex [&>*+*]:-ml-3.5">
        {items.slice(0, 3).map((i) => (
          <Thumb key={i.showId} path={i.posterPath} />
        ))}
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted" />
    </Link>
  );
}

/** Phones open the two quiet panels from here; the desktop rail already lists them. */
function More() {
  return (
    <section className="mt-8 lg:hidden">
      <h2 className="text-lg font-bold">Visto</h2>
      {[
        { href: "/stats", label: "Statistiche", icon: ChartIcon },
        { href: "/settings", label: "Impostazioni", icon: SlidersIcon },
      ].map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} scroll={false} aria-haspopup="dialog" className="flex min-h-14 items-center gap-3 rounded-md">
          <Icon className="size-6" />
          <span className="flex-1 font-bold">{label}</span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted" />
        </Link>
      ))}
    </section>
  );
}
