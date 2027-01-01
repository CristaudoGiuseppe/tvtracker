import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShowDetail, libraryGroupFor, type DetailSeason, type LibraryGroup } from "@/lib/watch-next";
import { getShowFull, TmdbError } from "@/lib/tmdb";
import { ArtPage } from "@/components/art";
import { Overview, ProvidersRow } from "@/components/providers-row";
import { BackLink } from "@/components/rating";
import { FavoriteToggle, ShowDetail } from "@/components/show-detail-header";
import type { StoredStatus } from "@/components/status-menu";
import { Page } from "@/components/ui";

export const dynamic = "force-dynamic";

// Same rule as lib/stats: episode, then show, then 40 minutes.
const DEFAULT_EPISODE_RUNTIME = 40;

function parseGenres(json: string | null): string[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function seasonSort(a: number, b: number): number {
  if (a === 0) return 1;
  if (b === 0) return -1;
  return a - b;
}

type ViewModel = {
  name: string;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  genres: string[];
  seasons: DetailSeason[];
  episodeRunTime: number | null;
  watchProviders: string | null;
  /** Null when the show is not in the library. */
  library: { status: StoredStatus; watchingAs: LibraryGroup; rating: number | null; favorite: boolean } | null;
};

// Cached per request: the page and its <title> read the same show.
const loadViewModel = cache(async (showId: number): Promise<ViewModel | null> => {
  if (!Number.isInteger(showId)) return null;
  const detail = getShowDetail(showId);
  if (detail) {
    const { show, lib, progress } = detail;
    return {
      name: show.name,
      overview: show.overview,
      posterPath: show.posterPath,
      backdropPath: show.backdropPath,
      genres: parseGenres(show.genres),
      seasons: detail.seasons,
      episodeRunTime: show.episodeRunTime,
      watchProviders: show.watchProviders,
      library: {
        status: lib.status as StoredStatus,
        watchingAs: libraryGroupFor("watching", progress),
        rating: detail.rating,
        favorite: lib.isFavorite === 1,
      },
    };
  }

  // Not in library: render straight from TMDB without persisting.
  let full;
  try {
    full = await getShowFull(showId);
  } catch (err) {
    if (err instanceof TmdbError) return null;
    throw err;
  }
  return {
    name: full.name,
    overview: full.overview,
    posterPath: full.poster_path,
    backdropPath: full.backdrop_path,
    genres: full.genres.map((g) => g.name),
    seasons: full.seasons
      .filter((s) => s.episodes.length > 0)
      .sort((a, b) => seasonSort(a.season_number, b.season_number))
      .map((s) => ({
        seasonNumber: s.season_number,
        name: s.name,
        episodes: s.episodes.map((e) => ({
          tmdbId: e.id,
          seasonNumber: e.season_number,
          episodeNumber: e.episode_number,
          name: e.name,
          stillPath: e.still_path,
          airDate: e.air_date,
          runtime: e.runtime,
          watched: false,
          watchCount: 0,
        })),
      })),
    episodeRunTime: null,
    watchProviders: null,
    library: null,
  };
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const vm = await loadViewModel(Number((await params).id));
  return vm ? { title: vm.name } : {};
}

export default async function ShowDetailPage({ params }: Props) {
  const showId = Number((await params).id);
  const vm = await loadViewModel(showId);
  if (!vm) notFound();

  return (
    <ArtPage backdropPath={vm.backdropPath} posterPath={vm.posterPath}>
      {/* The list puts its own scroll back */}
      <BackLink href="/shows" label="Serie" scroll={false} />
      {vm.library && <FavoriteToggle showId={showId} favorite={vm.library.favorite} />}

      <Page className="pt-0!">
        <ShowDetail
          showId={showId}
          name={vm.name}
          library={vm.library}
          seasons={vm.seasons}
          fallbackRuntime={vm.episodeRunTime ?? DEFAULT_EPISODE_RUNTIME}
          today={new Date().toISOString().slice(0, 10)}
          overview={<Overview text={vm.overview} facts={vm.genres} />}
        />
        <div className="mt-8">
          <ProvidersRow title="Dove guardarla" json={vm.watchProviders} />
        </div>
      </Page>
    </ArtPage>
  );
}
