"use client";

// Guarda: one next episode, at most two more shows, then the page ends. Nothing takes
// the place of a show you catch up with: the list gets shorter until you are done.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArtPage } from "./art";
import { celebrate } from "./confetti";
import { CheckIcon, DiceIcon } from "./icons";
import { ProfileMenu } from "./profile-menu";
import { ShowBar } from "./show-bar";
import { dismissUndo, toast } from "./toast";
import { BigFact, Button, CheckRing, EmptyState, Page, PageTitle, Thumb, buttonClass, cn } from "./ui";
import { formatRuntime, formatTimeLeft } from "@/lib/format";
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
  /** To watch every aired episode still missing. */
  minutesLeft: number;
};

const code = (e: QueueEpisode) => `S${e.seasonNumber} E${e.episodeNumber}`;

/** Refreshes metadata in the background; the endpoint throttles itself. */
function useSyncOnMount() {
  useEffect(() => {
    send("/api/sync", "POST").catch(() => {});
  }, []);
}

export function WatchNextHome({
  watchingAnything,
  ...queue
}: {
  now: QueueItem[];
  other: QueueItem[];
  unstarted: QueueItem[];
  watchingAnything: boolean;
}) {
  useSyncOnMount();
  const router = useRouter();

  // Who is where is fixed for the visit: a check-in advances a show in place.
  const [{ now, other, unstarted }] = useState(queue);
  const [items, setItems] = useState(() => new Map([...now, ...other, ...unstarted].map((i) => [i.showId, i])));
  const [caughtUp, setCaughtUp] = useState<ReadonlySet<number>>(new Set());
  /** From Sorprendimi: it goes first, and the next one takes its place. */
  const [pick, setPick] = useState<number | null>(null);
  const busy = useRef(new Set<number>());

  const todo = (i: QueueItem) => !caughtUp.has(i.showId);
  const latest = (list: QueueItem[]) => list.map((i) => items.get(i.showId)!);
  const shown = [...(pick === null ? [] : [items.get(pick)!]), ...latest(now).filter((i) => i.showId !== pick)];
  const hero = shown.find(todo);
  const rows = shown.filter((i) => i !== hero);
  const rest = (list: QueueItem[]) => latest(list).filter((i) => todo(i) && i.showId !== pick);
  const pool = [...items.values()].filter((i) => todo(i) && i !== hero);

  function put(item: QueueItem, isCaughtUp = false) {
    setItems((cur) => new Map(cur).set(item.showId, item));
    setCaughtUp((cur) => {
      const next = new Set(cur);
      if (isCaughtUp) next.add(item.showId);
      else next.delete(item.showId);
      return next;
    });
  }

  async function checkIn(item: QueueItem) {
    if (busy.current.has(item.showId)) return;
    busy.current.add(item.showId);
    dismissUndo();
    try {
      const data = await hold(
        send<{ next: QueueEpisode | null; progress: { seasons: SeasonCells[]; minutesLeft: number } }>("/api/checkin", "POST", {
          episodeId: item.next.tmdbId,
        }),
      );
      if (data.next) put({ ...item, next: data.next, ...data.progress });
      else put(item, true);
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
      put(item);
      router.refresh();
    } catch {
      toast("Non sono riuscito ad annullare. Riprova.", { variant: "error" });
    } finally {
      busy.current.delete(item.showId);
    }
  }

  function surprise() {
    setPick(pool[Math.floor(Math.random() * pool.length)].showId);
    window.scrollTo(0, 0);
  }

  const others = (
    <div className="mt-6 grid gap-3 empty:hidden">
      {pool.length > 0 && (
        <Button variant="soft" size="lg" onClick={surprise}>
          <DiceIcon className="size-6" />
          Sorprendimi
        </Button>
      )}
      <Group title="Riprendi una serie" state="in corso" items={rest(other)} href="/shows?status=watching" />
      <Group title="Inizia una serie" state="mai iniziate" items={rest(unstarted)} href="/shows?status=to_start" />
    </div>
  );

  if (!hero) {
    const message =
      pool.length === 0
        ? watchingAnything
          ? { title: "Sei in pari con tutto", description: "Hai visto tutti gli episodi usciti. In Prossimamente trovi quando arrivano i nuovi." }
          : { title: "Nessun episodio da vedere", description: "Aggiungi una serie: il prossimo episodio comparirà qui, da segnare con un tocco." }
        : now.length + other.length > 0
          ? { title: "Per ora è tutto", description: "Hai finito le serie di queste settimane. Se ti va ancora, qui sotto trovi le altre." }
          : { title: "Da dove inizi?", description: "Segna il primo episodio di una serie e il prossimo comparirà qui." };
    return (
      <Page>
        <PageTitle title="Guarda" action={<ProfileMenu />} />
        <EmptyState
          {...message}
          action={
            pool.length === 0 && (
              <Link href={watchingAnything ? "/upcoming" : "/explore"} className={buttonClass("primary")}>
                {watchingAnything ? "Vedi cosa arriva" : "Cerca una serie"}
              </Link>
            )
          }
        />
        {others}
      </Page>
    );
  }

  const left = countCells(hero.seasons, "m");
  const toCome = countCells(hero.seasons, "u") > 0;
  const runtime = formatRuntime(hero.next.runtime ?? hero.fallbackRuntime);

  return (
    <ArtPage backdropPath={hero.backdropPath} posterPath={hero.posterPath}>
      <ProfileMenu className="absolute! right-4 top-4" />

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
            <p className="mt-1 line-clamp-2">
              {hero.next.name || `Episodio ${hero.next.episodeNumber}`}
              {runtime && <span className="text-muted">, {runtime}</span>}
            </p>
          </div>
          <ShowBar seasons={hero.seasons} className="mt-5 h-1.5" />
          <p className="mt-2 flex items-baseline justify-between gap-3 text-sm text-muted">
            <span>
              <span className="text-base font-bold text-ink">
                {left === 1 ? "Ultimo episodio" : formatTimeLeft(hero.minutesLeft)}
              </span>{" "}
              {toCome ? "per metterti in pari" : "per finirla"}
            </span>
            {left > 1 && <span className="shrink-0">{left} episodi</span>}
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
                        {todo(item) ? [code(item.next), item.next.name].filter(Boolean).join(", ") : "In pari"}
                      </span>
                    </span>
                  </Link>
                  {todo(item) ? (
                    <CheckRing
                      onToggle={() => checkIn(item)}
                      label={`Segna ${item.name} ${code(item.next)} come visto`}
                    />
                  ) : (
                    <span className="grid size-11 shrink-0 place-items-center text-muted">
                      <CheckIcon className="size-5" strokeWidth={2.25} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {others}
        </div>
      </Page>
    </ArtPage>
  );
}

/** A group of shows as one button: its covers fill it, and fade out under the words. */
function Group({ title, state, items, href }: { title: string; state: string; items: QueueItem[]; href: string }) {
  const covers = items.filter((i) => i.posterPath).slice(0, 6);
  if (items.length === 0) return null;
  return (
    <Link
      href={href}
      className={cn(buttonClass("soft", "lg"), "relative h-28 justify-start! overflow-hidden text-left")}
    >
      <span aria-hidden="true" className="covers absolute inset-y-0 left-16 right-0 flex">
        {covers.map((i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i.showId}
            src={`https://image.tmdb.org/t/p/w342${i.posterPath}`}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full min-w-0 flex-1 object-cover"
          />
        ))}
      </span>
      <span className="relative w-22">
        <span className="snug block text-lg font-bold">{title}</span>
        <span className="mt-1 block whitespace-nowrap text-sm">
          {items.length} {state}
        </span>
      </span>
    </Link>
  );
}
