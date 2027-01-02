import { Suspense, type ReactNode } from "react";
import { LibraryPane, type LibraryShow, type Platform } from "@/components/library-pane";
import { getSetting } from "@/lib/settings";
import { getLibraryGrouped, type LibraryGroup, type LibraryGroupItem } from "@/lib/watch-next";

export const dynamic = "force-dynamic";

function toShow(group: LibraryGroup, { show, lib, progress, genres, providers, lastWatchedAt }: LibraryGroupItem): LibraryShow {
  const next = progress.nextEpisode;
  return {
    id: show.tmdbId,
    name: show.name,
    posterPath: show.posterPath,
    group,
    favorite: lib.isFavorite === 1,
    seasons: progress.seasons,
    minutesLeft: progress.minutesLeft,
    next: next && { tmdbId: next.tmdbId, seasonNumber: next.seasonNumber, episodeNumber: next.episodeNumber },
    genres,
    providers: providers.map((p) => p.id),
    lastWatchedAt,
  };
}

/** The library list and an open show share this layout, so the list keeps its place while shows change. */
export default function LibraryLayout({ children }: { children: ReactNode }) {
  const groups = Object.entries(getLibraryGrouped()) as [LibraryGroup, LibraryGroupItem[]][];
  const shows = groups.flatMap(([group, items]) => items.map((item) => toShow(group, item)));

  const platforms = new Map<number, Platform & { shows: number }>();
  for (const { id, name, logoPath } of groups.flatMap(([, items]) => items.flatMap((i) => i.providers))) {
    platforms.set(id, { id, name, logoPath, shows: (platforms.get(id)?.shows ?? 0) + 1 });
  }
  // The ones that carry most of the library first: TMDB lists dozens of small channels.
  const byUse = [...platforms.values()].sort((a, b) => b.shows - a.shows || a.name.localeCompare(b.name, "it"));

  return (
    <div className="lg:flex">
      <Suspense>
        <LibraryPane
          shows={shows}
          platforms={byUse}
          savedView={getSetting("view.myshows")}
        />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
