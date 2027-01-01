import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMovieDetail } from "@/lib/movies";
import { getMovie, TmdbError } from "@/lib/tmdb";
import { ArtPage } from "@/components/art";
import { MovieDetail, type MovieRecord } from "@/components/movie-detail-controls";
import { Overview, ProvidersRow } from "@/components/providers-row";
import { BackLink } from "@/components/rating";
import { Page } from "@/components/ui";

export const dynamic = "force-dynamic";

function parseGenres(json: string | null): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

type ViewModel = {
  title: string;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  genres: string[];
  runtime: number | null;
  year: string | null;
  record: MovieRecord;
  rating: number | null;
  watchProviders: string | null;
};

// Cached per request: the page and its <title> read the same film.
const loadViewModel = cache(async (movieId: number): Promise<ViewModel | null> => {
  if (!Number.isInteger(movieId)) return null;
  const detail = getMovieDetail(movieId);
  if (detail) {
    const m = detail.movie;
    return {
      title: m.title,
      overview: m.overview,
      posterPath: m.posterPath,
      backdropPath: m.backdropPath,
      genres: parseGenres(m.genres),
      runtime: m.runtime,
      year: m.releaseDate ? m.releaseDate.slice(0, 4) : null,
      record: { state: detail.state, watchedAt: detail.watchedAt, watchCount: detail.watchCount },
      rating: detail.rating,
      watchProviders: m.watchProviders,
    };
  }

  // Not in library: render straight from TMDB without persisting.
  let movie;
  try {
    movie = await getMovie(movieId);
  } catch (err) {
    if (err instanceof TmdbError) return null;
    throw err;
  }
  return {
    title: movie.title,
    overview: movie.overview,
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    genres: movie.genres.map((g) => g.name),
    runtime: movie.runtime,
    year: movie.release_date ? movie.release_date.slice(0, 4) : null,
    record: { state: null, watchedAt: null, watchCount: 0 },
    rating: null,
    watchProviders: null,
  };
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const vm = await loadViewModel(Number((await params).id));
  return vm ? { title: vm.title } : {};
}

export default async function MovieDetailPage({ params }: Props) {
  const movieId = Number((await params).id);
  const vm = await loadViewModel(movieId);
  if (!vm) notFound();

  // Once seen, the headline shows the viewing: the film's own year moves down here
  const facts = vm.record.state === "watched" && vm.year ? [vm.year, ...vm.genres] : vm.genres;

  return (
    <ArtPage backdropPath={vm.backdropPath} posterPath={vm.posterPath}>
      <BackLink href="/movies" label="Film" />
      <Page className="pt-0!">
        <MovieDetail
          movieId={movieId}
          title={vm.title}
          runtime={vm.runtime}
          year={vm.year}
          record={vm.record}
          rating={vm.rating}
        >
          <Overview text={vm.overview} facts={facts} />
          <ProvidersRow title="Dove guardarlo" json={vm.watchProviders} />
        </MovieDetail>
      </Page>
    </ArtPage>
  );
}
