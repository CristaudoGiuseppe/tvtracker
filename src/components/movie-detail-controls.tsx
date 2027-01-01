"use client";

// The movie page: how long it is, or when you saw it, and the one thing to do.
import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { hold, send } from "@/lib/client";
import { formatDateIt, formatRuntime } from "@/lib/format";
import type { MovieState } from "@/lib/movies";
import { CheckIcon, PlusIcon, RepeatIcon } from "./icons";
import { Fact, RatingFact, useOptimisticSave } from "./rating";
import { ConfirmSheet } from "./sheet";
import { dismissUndo, toast } from "./toast";
import { BigFact, Button } from "./ui";

const RETRY = "Non sono riuscito a salvare. Riprova.";

/** `state` is null when the movie is not in the library. */
export type MovieRecord = { state: MovieState | null; watchedAt: string | null; watchCount: number };

export function MovieDetail({
  movieId,
  title,
  runtime,
  year,
  record,
  rating,
  children,
}: {
  movieId: number;
  title: string;
  runtime: number | null;
  year: string | null;
  record: MovieRecord;
  rating: number | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const [view, save] = useOptimisticSave(record);
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false);
  const seen = view.state === "watched";

  /** Saves a change and offers to put back what was there before. */
  async function change(next: MovieRecord, request: () => Promise<unknown>, undo: () => Promise<unknown>, message: string) {
    if (busy.current) return;
    const putBack = async () => {
      busy.current = true;
      await save(() => view, undo, RETRY);
      busy.current = false;
    };
    busy.current = true;
    dismissUndo();
    const ok = await save(() => next, () => hold(request()), RETRY);
    busy.current = false;
    if (ok) toast(message, { action: { label: "Annulla", onClick: putBack } });
  }

  const add = (state: MovieState) => () => send("/api/library/movies", "POST", { tmdbId: movieId, state });
  const remove = () => send(`/api/library/movies/${movieId}`, "DELETE");

  function checkIn() {
    change(
      { state: "watched", watchedAt: new Date().toISOString().slice(0, 10), watchCount: view.watchCount + 1 },
      view.state ? () => send("/api/checkin", "POST", { movieId }) : add("watched"),
      view.state ? () => send("/api/checkin", "DELETE", { movieId }) : remove,
      seen ? "Un’altra visione segnata." : "Film segnato come visto.",
    );
  }

  async function removeForGood() {
    dismissUndo();
    try {
      await remove();
      router.push("/movies");
      router.refresh();
    } catch {
      toast("Non sono riuscito a rimuovere il film. Riprova.", { variant: "error" });
    }
  }

  // The number: the last viewing, else the length, else the year. Never empty.
  const [day, month, seenYear] = formatDateIt(seen ? view.watchedAt : null).split(" ");
  const length = [
    { value: Math.floor((runtime ?? 0) / 60), unit: "h" },
    { value: (runtime ?? 0) % 60, unit: "min" },
  ].filter((p) => p.value > 0);
  let parts: { value: string | number; unit: string }[] = length;
  let line = year;
  if (month) {
    parts = [{ value: day, unit: month }];
    line = [seenYear, formatRuntime(runtime)].filter(Boolean).join(", ");
  } else if (length.length === 0 && year) {
    parts = [{ value: year, unit: "" }];
    line = null;
  }

  return (
    <div className="@container">
      <header className="flex flex-col gap-4 @2xl:flex-row @2xl:items-end @2xl:justify-between @2xl:gap-8">
        <div className="min-w-0">
          <h1 className="snug text-xl font-bold">{title}</h1>
          {parts.length > 0 && <BigFact className="mt-1" parts={parts} />}
          {line && <p className="mt-1">{line}</p>}
        </div>
        <div className="grid shrink-0 gap-3 @2xl:min-w-60">
          {seen ? (
            <Button variant="secondary" size="lg" onClick={checkIn}>
              <RepeatIcon className="size-5" />
              Segna un’altra visione
            </Button>
          ) : (
            <Button variant="accent" size="lg" onClick={checkIn}>
              <CheckIcon className="size-5" strokeWidth={2.25} />
              Segna come visto
            </Button>
          )}
          {!view.state && (
            <Button
              variant="secondary"
              onClick={() =>
                change({ ...view, state: "watchlist" }, add("watchlist"), remove, "Aggiunto ai film da vedere.")
              }
            >
              <PlusIcon className="size-5" />
              Aggiungi alla lista
            </Button>
          )}
        </div>
      </header>

      {(seen || rating !== null) && (
        <div className="mt-4 flex gap-12">
          <RatingFact kind="movie" targetId={movieId} rating={rating} />
          {seen && view.watchCount > 0 && <Fact label="Visioni">{view.watchCount}</Fact>}
        </div>
      )}

      <div className="mt-6 grid gap-8">{children}</div>

      {view.state && (
        <>
          <Button variant="danger" className="mt-12" onClick={() => setConfirming(true)}>
            Rimuovi
          </Button>
          <ConfirmSheet
            open={confirming}
            onClose={() => setConfirming(false)}
            title={`Rimuovere ${title}?`}
            body="Si cancellano anche le visioni e il voto. Non si può annullare."
            confirmLabel="Rimuovi"
            onConfirm={removeForGood}
            danger
          />
        </>
      )}
    </div>
  );
}
