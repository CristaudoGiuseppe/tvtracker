import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MoviesLibrary, type LibraryMovie } from "@/components/movies-library";
import { EmptyState, Page, PageTitle, buttonClass } from "@/components/ui";
import { getLibraryMovies } from "@/lib/movies";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Film" };

export default function MoviesPage() {
  const movies = getLibraryMovies().map(
    ({ movie, state, watchedAt }): LibraryMovie => ({
      id: movie.tmdbId,
      title: movie.title,
      posterPath: movie.posterPath,
      runtime: movie.runtime,
      year: movie.releaseDate?.slice(0, 4) ?? null,
      seen: state === "watched",
      watchedAt,
    }),
  );

  return (
    <Page>
      <PageTitle title="Film" />
      {movies.length === 0 ? (
        <EmptyState
          title="Nessun film nella libreria"
          description="Cerca un film per metterlo tra quelli da vedere o segnarlo come già visto."
          action={
            <Link href="/explore" className={buttonClass("primary")}>
              Cerca un film
            </Link>
          }
        />
      ) : (
        <Suspense>
          <MoviesLibrary movies={movies} />
        </Suspense>
      )}
    </Page>
  );
}
