// Folds the flat list of upcoming episodes into what the Prossimamente screen prints:
// one row per run of consecutive episodes, grouped by day. Pure.
import type { getUpcoming } from './watch-next';

type UpcomingItem = ReturnType<typeof getUpcoming>[number];

export type UpcomingRow = {
  show: UpcomingItem['show'];
  seasonNumber: number;
  from: number;
  to: number;
  count: number;
  name: string | null; // only when the row is a single episode
  isSeasonPremiere: boolean; // never for specials (season 0)
};

export type UpcomingGroup = { date: string; rows: UpcomingRow[] };

/** `items` must be ordered by date; episodes of one show may come in any order. */
export function groupUpcoming(items: UpcomingItem[]): UpcomingGroup[] {
  const days = new Map<string, Map<number, UpcomingItem[]>>();
  for (const item of items) {
    const date = item.episode.airDate!;
    const byShow = days.get(date) ?? new Map<number, UpcomingItem[]>();
    byShow.set(item.show.tmdbId, [...(byShow.get(item.show.tmdbId) ?? []), item]);
    days.set(date, byShow);
  }
  return [...days].map(([date, byShow]) => ({ date, rows: [...byShow.values()].flatMap(toRows) }));
}

/** One show on one day: a gap in the numbering or another season starts a new row. */
function toRows(items: UpcomingItem[]): UpcomingRow[] {
  const sorted = [...items].sort(
    (a, b) =>
      a.episode.seasonNumber - b.episode.seasonNumber || a.episode.episodeNumber - b.episode.episodeNumber,
  );
  const rows: UpcomingRow[] = [];
  for (const { show, episode, isSeasonPremiere } of sorted) {
    const last = rows[rows.length - 1];
    if (last && last.seasonNumber === episode.seasonNumber && last.to + 1 === episode.episodeNumber) {
      last.to = episode.episodeNumber;
      last.count += 1;
      last.name = null;
    } else {
      rows.push({
        show,
        seasonNumber: episode.seasonNumber,
        from: episode.episodeNumber,
        to: episode.episodeNumber,
        count: 1,
        name: episode.name,
        isSeasonPremiere: isSeasonPremiere && episode.seasonNumber > 0,
      });
    }
  }
  return rows;
}
