"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/lib/client";
import { Button, Poster, Skeleton, cn } from "./ui";
import { SearchIcon, PlusIcon, CheckIcon } from "./icons";
import { toast } from "./toast";
import { AddShowIntent } from "./add-show-intent";

export type ExploreResult = {
  id: number;
  kind: "tv" | "movie";
  name: string;
  poster_path: string | null;
  first_air_date?: string;
  release_date?: string;
  vote_average: number;
};

const DEBOUNCE_MS = 300;

function yearOf(r: ExploreResult): string | null {
  const d = r.kind === "tv" ? r.first_air_date : r.release_date;
  return d ? d.slice(0, 4) : null;
}

/* -------------------------------- AddButton ------------------------------ */

function AddButton({
  id,
  kind,
  inLibrary,
  onAdded,
}: {
  id: number;
  kind: "tv" | "movie";
  inLibrary: boolean;
  onAdded?: () => void;
}) {
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [pending, setPending] = useState(false);
  const inLib = added || inLibrary;

  async function add() {
    if (pending || inLib) return;
    setPending(true);
    try {
      await send("/api/library/movies", "POST", { tmdbId: id, state: "watchlist" });
      setAdded(true);
      onAdded?.();
      router.refresh();
    } catch {
      toast("Non sono riuscito ad aggiungere il film. Riprova.", { variant: "error" });
    } finally {
      setPending(false);
    }
  }

  if (inLib) {
    return (
      <p className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted">
        <CheckIcon className="size-5" />
        In libreria
      </p>
    );
  }

  // Shows get add-with-intent (start watching / save for later); movies go straight to the watchlist.
  if (kind === "tv") {
    return <AddShowIntent tmdbId={id} variant="card" onAdded={onAdded} />;
  }

  return (
    <Button variant="secondary" onClick={add} className="w-full">
      <PlusIcon className="size-5" />
      {pending ? "Aggiungo…" : "Aggiungi"}
    </Button>
  );
}

/* ------------------------------- ExploreCard ----------------------------- */

export function ExploreCard({
  result,
  inLibrary,
  onAdded,
}: {
  result: ExploreResult;
  inLibrary: boolean;
  onAdded?: () => void;
}) {
  const href = result.kind === "tv" ? `/show/${result.id}` : `/movie/${result.id}`;

  return (
    <div className="flex w-full min-w-0 flex-col">
      <Link href={href} className="mb-2 block flex-1 rounded-md">
        {/* The name below already says it */}
        <span aria-hidden="true">
          <Poster path={result.poster_path} alt={result.name} />
        </span>
        <span className="snug mt-2 line-clamp-2 leading-5 font-bold">{result.name}</span>
        <span className="block text-sm text-muted">
          {[result.kind === "tv" ? "Serie" : "Film", yearOf(result)].filter(Boolean).join(", ")}
        </span>
      </Link>
      <AddButton id={result.id} kind={result.kind} inLibrary={inLibrary} onAdded={onAdded} />
    </div>
  );
}

/* -------------------------------- SearchBox ------------------------------ */

const GRID = "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";

export function SearchBox({
  libraryShowIds,
  libraryMovieIds,
  children,
}: {
  libraryShowIds: number[];
  libraryMovieIds: number[];
  children: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExploreResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  // Derived from props on each render so router.refresh() delivers fresh library state;
  // justAdded keeps optimistic additions visible until the refresh lands.
  const showSet = useMemo(() => new Set(libraryShowIds), [libraryShowIds]);
  const movieSet = useMemo(() => new Set(libraryMovieIds), [libraryMovieIds]);
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed === "") {
      setResults(null);
      setLoading(false);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { results: ExploreResult[] };
        if (id === reqId.current) setResults(data.results);
      } catch {
        if (id === reqId.current) {
          setResults([]);
          toast("Ricerca non riuscita. Riprova.", { variant: "error" });
        }
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [trimmed]);

  function inLibrary(r: ExploreResult): boolean {
    if (justAdded.has(`${r.kind}-${r.id}`)) return true;
    return r.kind === "tv" ? showSet.has(r.id) : movieSet.has(r.id);
  }

  function markAdded(r: ExploreResult): void {
    setJustAdded((prev) => new Set(prev).add(`${r.kind}-${r.id}`));
  }

  const searching = trimmed !== "";

  return (
    <>
      <label className="relative mb-8 mt-4 block">
        <span className="sr-only">Cerca serie e film</span>
        <SearchIcon className="pointer-events-none absolute left-3 top-3 size-6 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Titolo di una serie o un film"
          className="h-12 w-full rounded-lg border border-edge bg-transparent pl-12 pr-4 text-base placeholder:text-muted"
        />
      </label>

      {!searching ? (
        children
      ) : loading && results === null ? (
        <div className={GRID}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[2/3] w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : results && results.length > 0 ? (
        <ul className={cn(GRID, "transition-opacity", loading && "opacity-60")}>
          {results.map((r) => (
            <li key={`${r.kind}-${r.id}`} className="flex min-w-0">
              <ExploreCard result={r} inLibrary={inLibrary(r)} onAdded={() => markAdded(r)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Nessun risultato per “{trimmed}”.</p>
      )}
    </>
  );
}
