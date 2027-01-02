"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Chips, useLiveRows } from "./library-shared";
import { dismissUndo, toast } from "./toast";
import { CheckRing, OVER_ART, Poster } from "./ui";
import { hold, send } from "@/lib/client";
import { formatDateIt, formatRuntime } from "@/lib/format";

export type LibraryMovie = {
  id: number;
  title: string;
  posterPath: string | null;
  runtime: number | null;
  year: string | null;
  seen: boolean;
  watchedAt: string | null;
};

type Tab = "watchlist" | "watched";

export function MoviesLibrary({ movies }: { movies: LibraryMovie[] }) {
  const [rows, put] = useLiveRows(movies);
  const lists: Record<Tab, LibraryMovie[]> = {
    watchlist: rows.filter((m) => !m.seen).sort((a, b) => a.title.localeCompare(b.title, "it")),
    // Most recent first; films without a date go last.
    watched: rows.filter((m) => m.seen).sort((a, b) => (b.watchedAt ?? "").localeCompare(a.watchedAt ?? "")),
  };

  // Fixed for the visit: marking the last film to watch must not switch tab.
  const [fallback] = useState<Tab>(lists.watchlist.length > 0 ? "watchlist" : "watched");
  const param = useSearchParams().get("tab");
  const tab: Tab = param === "watchlist" || param === "watched" ? param : fallback;

  return (
    <>
      <Chips
        label="Film da mostrare"
        items={[
          { key: "watchlist", label: "Da vedere", count: lists.watchlist.length },
          { key: "watched", label: "Visti", count: lists.watched.length },
        ]}
        value={tab}
        onSelect={(key) => window.history.replaceState(null, "", `/movies?tab=${key}`)}
        className="-mx-6 mt-3 px-6 lg:-mx-10 lg:px-10"
      />
      {lists[tab].length === 0 ? (
        <p className="py-12 text-muted">
          {tab === "watchlist"
            ? "Nessun film da vedere. Aggiungine uno da Cerca."
            : "Non hai ancora segnato film come visti."}
        </p>
      ) : (
        <ul key={tab} className="mt-4 grid animate-fade grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(136px,1fr))] sm:gap-x-4">
          {lists[tab].map((m) => (
            <MovieCard key={m.id} movie={m} onChange={put} />
          ))}
        </ul>
      )}
    </>
  );
}

function MovieCard({ movie, onChange }: { movie: LibraryMovie; onChange: (movie: LibraryMovie) => void }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const busy = useRef(false);

  async function checkIn() {
    if (busy.current) return;
    busy.current = true;
    setChecked(true);
    dismissUndo();
    try {
      await hold(send("/api/checkin", "POST", { movieId: movie.id }));
      onChange({ ...movie, seen: true, watchedAt: new Date().toISOString().slice(0, 19).replace("T", " ") });
      toast(`${movie.title} visto.`, { action: { label: "Annulla", onClick: undo } });
      router.refresh();
    } catch {
      toast("Non sono riuscito a segnarlo. Riprova.", { variant: "error" });
    } finally {
      busy.current = false;
      setChecked(false);
    }
  }

  async function undo() {
    try {
      await send("/api/checkin", "DELETE", { movieId: movie.id });
      onChange(movie);
      router.refresh();
    } catch {
      toast("Non sono riuscito ad annullare. Riprova.", { variant: "error" });
    }
  }

  const facts = movie.seen
    ? formatDateIt(movie.watchedAt)
    : [movie.year, formatRuntime(movie.runtime)].filter(Boolean).join(", ");

  return (
    <li className="relative min-w-0">
      <Link href={`/movie/${movie.id}`} className="block rounded-md">
        {/* The title below already names the film */}
        <span aria-hidden="true">
          <Poster path={movie.posterPath} alt={movie.title} />
        </span>
        <span className="snug mt-2 line-clamp-2 font-bold leading-5">{movie.title}</span>
        <span className="block text-sm text-muted">{facts}</span>
      </Link>
      {!movie.seen && (
        <span className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[2/3] items-end justify-end p-1">
          <CheckRing
            checked={checked}
            onToggle={checkIn}
            label={`Segna ${movie.title} come visto`}
            className={`pointer-events-auto ${OVER_ART}`}
          />
        </span>
      )}
    </li>
  );
}
