"use client";

// The show page: what is left, the next episode to mark, then the seasons.
// Owns the optimistic state, so the number, the boxes and the rows move together.
import { useRef, useState, type ReactNode } from "react";
import { hold, send } from "@/lib/client";
import { countdownIt } from "@/lib/format";
import { minutesLeft } from "@/lib/season-progress";
import type { DetailEpisode, DetailSeason, LibraryGroup } from "@/lib/watch-next";
import { AddShowIntent } from "./add-show-intent";
import { celebrate } from "./confetti";
import { CheckIcon, HeartIcon } from "./icons";
import { Fact, RatingFact, useOptimisticSave } from "./rating";
import { SeasonTabs } from "./season-tabs";
import { StatusMenu, type StoredStatus } from "./status-menu";
import { dismissUndo, toast } from "./toast";
import { BigFact, Button, IconButton, OVER_ART, cn } from "./ui";

const RETRY = "Non sono riuscito a salvare. Riprova.";
const code = (e: DetailEpisode) => `S${e.seasonNumber} E${e.episodeNumber}`;
const count = (n: number) => n.toLocaleString("it-IT", { useGrouping: "always" });

export function FavoriteToggle({ showId, favorite }: { showId: number; favorite: boolean }) {
  const [current, save] = useOptimisticSave(favorite);
  const busy = useRef(false);

  async function toggle() {
    if (busy.current) return;
    busy.current = true;
    // The server flips the value: `favorite: true` means "toggle"
    await save((v) => !v, () => send(`/api/library/shows/${showId}`, "PATCH", { favorite: true }), RETRY);
    busy.current = false;
  }

  return (
    <IconButton
      label="Preferita"
      aria-pressed={current}
      onClick={toggle}
      className={cn("absolute right-4 top-4 lg:right-8 lg:top-6", OVER_ART)}
    >
      <HeartIcon className="size-6" fill={current ? "currentColor" : "none"} />
    </IconButton>
  );
}

/** "5 h 36 min", or days and hours when it would take more than two days. */
function timeParts(minutes: number) {
  const parts =
    minutes >= 48 * 60
      ? [
          { value: Math.floor(minutes / 1440), unit: "giorni" },
          { value: Math.floor((minutes % 1440) / 60), unit: "h" },
        ]
      : [
          { value: Math.floor(minutes / 60), unit: "h" },
          { value: minutes % 60, unit: "min" },
        ];
  return parts.filter((p) => p.value > 0);
}

export function ShowDetail({
  showId,
  name,
  library,
  seasons,
  fallbackRuntime,
  today,
  overview,
}: {
  showId: number;
  name: string;
  /** Null when the show is not in the library. `watchingAs` is what "In visione" displays as. */
  library: { status: StoredStatus; watchingAs: LibraryGroup; rating: number | null } | null;
  seasons: DetailSeason[];
  fallbackRuntime: number;
  today: string;
  overview: ReactNode;
}) {
  const [view, save] = useOptimisticSave({ seasons, status: library?.status ?? null });

  const regular = view.seasons.filter((s) => s.seasonNumber !== 0).flatMap((s) => s.episodes);
  const missing = regular.filter((e) => !e.watched && e.airDate !== null && e.airDate <= today);
  const seenCount = regular.filter((e) => e.watched).length;
  const next = missing[0] ?? null;

  const [selected, setSelected] = useState(
    () => (next ?? regular[regular.length - 1])?.seasonNumber ?? 0,
  );
  // A show you do not know yet explains itself before listing its episodes
  const [overviewFirst] = useState(!library || seenCount === 0);

  const busy = useRef(new Set<number>());

  /** Adds or removes one viewing. False when it failed or the same episode is still saving. */
  async function record(episode: DetailEpisode, delta: 1 | -1) {
    const id = episode.tmdbId;
    if (busy.current.has(id)) return false;
    busy.current.add(id);
    dismissUndo();
    const ok = await save(
      (v) => ({
        ...v,
        seasons: v.seasons.map((s) => ({
          ...s,
          episodes: s.episodes.map((e) =>
            e.tmdbId === id ? { ...e, watchCount: e.watchCount + delta, watched: e.watchCount + delta > 0 } : e,
          ),
        })),
      }),
      () => hold(send("/api/checkin", delta === 1 ? "POST" : "DELETE", { episodeId: id })),
      RETRY,
    );
    busy.current.delete(id);
    return ok;
  }

  async function checkIn(episode: DetailEpisode, onUndo?: () => void) {
    const last = missing.length === 1 && missing[0].tmdbId === episode.tmdbId;
    if (!(await record(episode, 1))) return false;
    if (last) celebrate();
    toast(episode.watched ? `${code(episode)}, un’altra visione.` : `${code(episode)} visto.`, {
      action: {
        label: "Annulla",
        onClick: async () => {
          if (await record(episode, -1)) onUndo?.();
        },
      },
    });
    return true;
  }

  async function toggle(episode: DetailEpisode) {
    if (!episode.watched) return checkIn(episode);
    const ok = await record(episode, -1);
    // The ring stays full after this, so say what happened
    if (ok && episode.watchCount > 1) toast(`${code(episode)}, tolta l’ultima visione.`);
  }

  /** Marks the next episode; the open season follows when it was the last one in it. */
  async function checkInNext() {
    if (!next || busy.current.size > 0) return;
    const back = () => setSelected(selected);
    if (missing[1] && selected === next.seasonNumber) setSelected(missing[1].seasonNumber);
    if (!(await checkIn(next, back))) back();
  }

  async function markAll(seasonNumber: number | null) {
    const pool = seasonNumber === null ? regular : view.seasons.find((s) => s.seasonNumber === seasonNumber)!.episodes;
    dismissUndo();
    const ids = new Set(pool.filter((e) => !e.watched && e.airDate !== null && e.airDate <= today).map((e) => e.tmdbId));
    const ok = await save(
      (v) => ({
        status: seasonNumber === null ? "finished" : v.status,
        seasons: v.seasons.map((s) => ({
          ...s,
          episodes: s.episodes.map((e) => (ids.has(e.tmdbId) ? { ...e, watchCount: 1, watched: true } : e)),
        })),
      }),
      () => send("/api/season-watched", "POST", seasonNumber === null ? { showId } : { showId, seasonNumber }),
      RETRY,
    );
    if (!ok) return;
    toast(ids.size === 1 ? "1 episodio segnato come visto." : `${count(ids.size)} episodi segnati come visti.`);
  }

  function headline(): { parts: { value: string | number; unit: string }[]; line: string } {
    const total = { value: count(regular.length), unit: regular.length === 1 ? "episodio" : "episodi" };
    const upcoming = regular
      .filter((e) => !e.watched && e.airDate !== null && e.airDate > today)
      .map((e) => e.airDate!)
      .sort()[0];

    if (regular.length === 0) return { parts: [], line: view.seasons.length > 0 ? "Solo episodi speciali" : "Nessun episodio, per ora" };
    if (!library) {
      const n = regular[regular.length - 1].seasonNumber;
      return { parts: [total], line: n === 1 ? "in una stagione" : `in ${n} stagioni` };
    }
    if (next) {
      return {
        parts: timeParts(minutesLeft(regular, today, fallbackRuntime)),
        line: `${regular.length > seenCount + missing.length ? "per metterti in pari" : "per finirla"}, ${missing.length === 1 ? "1 episodio" : `${count(missing.length)} episodi`}`,
      };
    }
    if (seenCount === 0) {
      return { parts: [total], line: upcoming ? `il primo esce ${countdownIt(upcoming)}` : "non ancora usciti" };
    }
    return {
      parts: [{ value: count(seenCount), unit: seenCount === 1 ? "visto" : "visti" }],
      line: [
        view.status === "watching" ? "In pari" : "Hai visto tutti gli episodi usciti",
        upcoming && `prossimo episodio ${countdownIt(upcoming)}`,
      ]
        .filter(Boolean)
        .join(", "),
    };
  }

  const { parts, line } = headline();

  return (
    <div className="@container">
      <header className="flex flex-col gap-4 @2xl:flex-row @2xl:items-end @2xl:justify-between @2xl:gap-8">
        <div className="min-w-0">
          <h1 className="snug text-xl font-bold">{name}</h1>
          {parts.length > 0 && <BigFact className="mt-1" parts={parts} />}
          <p className="mt-1">{line}</p>
        </div>
        {(next || !library) && (
          <div className="shrink-0 @2xl:min-w-60">
            {library ? (
              <Button variant="accent" size="lg" className="w-full" onClick={checkInNext}>
                <CheckIcon className="size-5" strokeWidth={2.25} />
                Segna {code(next)}
              </Button>
            ) : (
              <AddShowIntent tmdbId={showId} variant="hero" />
            )}
          </div>
        )}
      </header>

      {library && view.status && (
        <div className="mt-4 flex justify-between gap-4 @lg:justify-start @lg:gap-12">
          <StatusMenu
            stored={view.status}
            displayed={view.status === "watching" ? library.watchingAs : view.status}
            onChange={(status) =>
              save((v) => ({ ...v, status }), () => send(`/api/library/shows/${showId}`, "PATCH", { status }), RETRY)
            }
          />
          <RatingFact kind="show" targetId={showId} rating={library.rating} />
          <Fact label="Visti">{count(seenCount)}</Fact>
        </div>
      )}

      {overviewFirst && <div className="mt-6">{overview}</div>}
      {view.seasons.length > 0 && (
        <div className="mt-6">
          <SeasonTabs
            seasons={view.seasons}
            selected={selected}
            onSelect={setSelected}
            missingCount={missing.length}
            today={today}
            actions={library && { toggle, rewatch: checkIn, markAll }}
          />
        </div>
      )}
      {!overviewFirst && <div className="mt-8">{overview}</div>}
    </div>
  );
}
