// Pure per-season watch progress. "Aired" = airDate on/before today (UTC date
// string, lexical compare — same convention as lib/watch-next). Watched counts
// only among aired episodes: an unaired episode can't have been watched.
// Season 0 (specials) is NOT excluded here — the picker shows a specials chip
// with its own progress; whole-show progress exclusion lives in watch-next.

export type SeasonEpisodeProgress = {
  airDate: string | null;
  watched: boolean;
};

export type SeasonCounts = {
  airedCount: number;
  watchedCount: number;
};

export function seasonProgress(
  episodes: readonly SeasonEpisodeProgress[],
  today: string,
): SeasonCounts {
  let airedCount = 0;
  let watchedCount = 0;
  for (const e of episodes) {
    if (e.airDate === null || e.airDate > today) continue;
    airedCount += 1;
    if (e.watched) watchedCount += 1;
  }
  return { airedCount, watchedCount };
}

/**
 * One character per episode, in order: `s` seen, `m` aired and missing, `u` unaired or undated.
 * Compact on purpose: the library sends every season of every show to the client.
 */
export type SeasonCells = { seasonNumber: number; cells: string };

/** Regular seasons only (specials excluded), ascending. A seen episode is `s` even when undated. */
export function seasonCells(
  episodes: readonly (SeasonEpisodeProgress & { seasonNumber: number; episodeNumber: number })[],
  today: string,
): SeasonCells[] {
  const sorted = episodes
    .filter((e) => e.seasonNumber !== 0)
    .sort((a, b) => a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber);
  const out: SeasonCells[] = [];
  for (const e of sorted) {
    const cell = e.watched ? "s" : e.airDate !== null && e.airDate <= today ? "m" : "u";
    const last = out[out.length - 1];
    if (last?.seasonNumber === e.seasonNumber) last.cells += cell;
    else out.push({ seasonNumber: e.seasonNumber, cells: cell });
  }
  return out;
}

/** Where the next episode sits: the first aired, unseen one. Null when nothing is missing. */
export function firstMissing(
  seasons: readonly SeasonCells[],
): { seasonNumber: number; index: number } | null {
  for (const s of seasons) {
    const index = s.cells.indexOf("m");
    if (index >= 0) return { seasonNumber: s.seasonNumber, index };
  }
  return null;
}

/** Minutes needed to catch up: aired, unseen, regular episodes. `fallback` covers unknown runtimes. */
export function minutesLeft(
  episodes: readonly (SeasonEpisodeProgress & { seasonNumber: number; runtime: number | null })[],
  today: string,
  fallback: number,
): number {
  return episodes
    .filter((e) => e.seasonNumber !== 0 && !e.watched && e.airDate !== null && e.airDate <= today)
    .reduce((sum, e) => sum + (e.runtime ?? fallback), 0);
}

/** Episodes in one state across the show: "s" seen, "m" aired and missing, "u" unaired. */
export function countCells(seasons: SeasonCells[], cell: 's' | 'm' | 'u'): number {
  return seasons.reduce((n, s) => n + s.cells.split(cell).length - 1, 0);
}
