import type { Metadata } from "next";
import { getDb } from "@/db";
import { libraryShows, libraryMovies } from "@/db/schema";
import { trendingShows, trendingMovies } from "@/lib/tmdb";
import { Page, PageTitle } from "@/components/ui";
import { SearchBox, ExploreCard, type ExploreResult } from "@/components/search-box";

export const metadata: Metadata = { title: "Cerca" };
export const dynamic = "force-dynamic";

async function safeTrending(fn: () => Promise<ExploreResult[]>): Promise<ExploreResult[] | null> {
  try {
    return await fn();
  } catch {
    return null; // TMDB unreachable: degrade to a quiet notice, never crash.
  }
}

/** Scrolls inside itself, edge to edge; the first poster rests under the title. */
function Rail({
  title,
  items,
  librarySet,
}: {
  title: string;
  items: ExploreResult[];
  librarySet: Set<number>;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      <ul className="-mx-6 mt-3 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 py-1 lg:-mx-10 lg:scroll-px-10 lg:px-10">
        {items.map((r) => (
          <li key={r.id} className="flex w-36 shrink-0 snap-start">
            <ExploreCard result={r} inLibrary={librarySet.has(r.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ExplorePage() {
  const db = getDb();
  const showIds = db.select({ id: libraryShows.showId }).from(libraryShows).all().map((r) => r.id);
  const movieIds = db.select({ id: libraryMovies.movieId }).from(libraryMovies).all().map((r) => r.id);

  const [shows, movies] = await Promise.all([
    safeTrending(trendingShows),
    safeTrending(trendingMovies),
  ]);

  return (
    <Page>
      <PageTitle title="Cerca" />
      <SearchBox libraryShowIds={showIds} libraryMovieIds={movieIds}>
        {shows === null && movies === null ? (
          <p className="max-w-md text-muted">
            Le serie e i film di tendenza non sono raggiungibili in questo momento. Puoi comunque
            provare a cercare un titolo.
          </p>
        ) : (
          <div className="space-y-8">
            <Rail title="Serie di tendenza" items={shows ?? []} librarySet={new Set(showIds)} />
            <Rail title="Film di tendenza" items={movies ?? []} librarySet={new Set(movieIds)} />
          </div>
        )}
      </SearchBox>
    </Page>
  );
}
