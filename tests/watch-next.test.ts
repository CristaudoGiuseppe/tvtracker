import { describe, it, expect, beforeEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { getDb, resetDbForTests } from '../src/db';
import { shows, episodes, libraryShows, watches } from '../src/db/schema';
import type { LibStatus } from '../src/lib/library';
import {
  getShowProgress,
  getWatchNextList,
  getHomeQueue,
  getUpcoming,
  getLibraryGrouped,
  isWatchingAnything,
  libraryGroupFor,
} from '../src/lib/watch-next';

// --- date helpers: relative to real "today" so fixtures never go stale ---
function offsetDate(days: number): string {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}
const TODAY = offsetDate(0);
const YESTERDAY = offsetDate(-1);
const TOMORROW = offsetDate(1);
const IN_50_DAYS = offsetDate(50);
const IN_90_DAYS = offsetDate(90);
const IN_91_DAYS = offsetDate(91);

// --- seed helpers ---
function insertShow(id: number, name = `Show ${id}`): void {
  getDb().insert(shows).values({ tmdbId: id, name }).run();
}
function insertEpisode(id: number, showId: number, seasonNumber: number, episodeNumber: number, airDate: string | null): void {
  getDb().insert(episodes).values({ tmdbId: id, showId, seasonNumber, episodeNumber, airDate }).run();
}
function insertLib(showId: number, status: LibStatus, archived = 0): void {
  getDb().insert(libraryShows).values({ showId, status, archived, addedAt: '2020-01-01 00:00:00' }).run();
}
function insertWatch(episodeId: number, showId: number, watchedAt: string, rewatchIndex = 0): void {
  getDb().insert(watches).values({ kind: 'episode', episodeId, showId, watchedAt, rewatchIndex }).run();
}

describe('watch-next', () => {
  beforeEach(() => resetDbForTests());

  describe('getShowProgress', () => {
    it('next episode skips specials and unaired episodes', () => {
      insertShow(1);
      insertEpisode(100, 1, 0, 1, YESTERDAY); // special, aired
      insertEpisode(101, 1, 1, 1, YESTERDAY); // aired, watched
      insertEpisode(102, 1, 1, 2, YESTERDAY); // aired, unwatched -> expected next
      insertEpisode(103, 1, 2, 1, TOMORROW); // future
      insertWatch(101, 1, '2024-01-01 00:00:00');

      const progress = getShowProgress(1);
      expect(progress.airedCount).toBe(2); // season 1 only, season 0 excluded
      expect(progress.watchedCount).toBe(1);
      expect(progress.nextEpisode?.tmdbId).toBe(102);
      expect(progress.upToDate).toBe(false);
    });

    it('counts the minutes still to watch, falling back to the show and then to 40', () => {
      insertShow(1);
      insertEpisode(101, 1, 1, 1, YESTERDAY);
      insertEpisode(102, 1, 1, 2, YESTERDAY);
      insertEpisode(103, 1, 1, 3, YESTERDAY);
      insertEpisode(104, 1, 1, 4, TOMORROW); // not out yet
      insertWatch(101, 1, '2024-01-01 00:00:00');
      getDb().update(episodes).set({ runtime: 25 }).where(eq(episodes.tmdbId, 102)).run();
      expect(getShowProgress(1).minutesLeft).toBe(25 + 40);
      getDb().update(shows).set({ episodeRunTime: 50 }).run();
      expect(getShowProgress(1).minutesLeft).toBe(25 + 50);
    });

    it('rewatches do not inflate watchedCount', () => {
      insertShow(2);
      insertEpisode(200, 2, 1, 1, YESTERDAY);
      insertEpisode(201, 2, 1, 2, YESTERDAY);
      insertWatch(200, 2, '2024-01-01 00:00:00', 0);
      insertWatch(200, 2, '2024-02-01 00:00:00', 1); // rewatch of same episode

      const progress = getShowProgress(2);
      expect(progress.watchedCount).toBe(1);
      expect(progress.nextEpisode?.tmdbId).toBe(201);
    });

    it('upToDate is true when all aired non-special episodes are watched', () => {
      insertShow(3);
      insertEpisode(300, 3, 1, 1, YESTERDAY);
      insertEpisode(301, 3, 1, 2, YESTERDAY);
      insertEpisode(302, 3, 2, 1, TOMORROW); // future, does not count
      insertWatch(300, 3, '2024-01-01 00:00:00');
      insertWatch(301, 3, '2024-01-02 00:00:00');

      const progress = getShowProgress(3);
      expect(progress.airedCount).toBe(2);
      expect(progress.watchedCount).toBe(2);
      expect(progress.upToDate).toBe(true);
      expect(progress.nextEpisode).toBeNull();
    });

    it('upToDate is false when there are no aired episodes yet', () => {
      insertShow(4);
      insertEpisode(400, 4, 1, 1, TOMORROW);
      const progress = getShowProgress(4);
      expect(progress.airedCount).toBe(0);
      expect(progress.upToDate).toBe(false);
      expect(progress.nextEpisode).toBeNull();
    });
  });

  describe('getWatchNextList', () => {
    it('includes only "watching" non-archived shows that have a next episode, ordered by recency (nulls last)', () => {
      // show 10: watching, watched an episode recently -> should be first
      insertShow(10, 'Recent Show');
      insertLib(10, 'watching');
      insertEpisode(1000, 10, 1, 1, YESTERDAY);
      insertEpisode(1001, 10, 1, 2, YESTERDAY);
      insertWatch(1000, 10, '2024-06-01 00:00:00');

      // show 11: watching, watched a while ago -> should be second
      insertShow(11, 'Older Show');
      insertLib(11, 'watching');
      insertEpisode(1100, 11, 1, 1, YESTERDAY);
      insertEpisode(1101, 11, 1, 2, YESTERDAY);
      insertWatch(1100, 11, '2024-01-01 00:00:00');

      // show 12: watching, never watched anything -> should be last (null lastWatchedAt)
      insertShow(12, 'Never Watched Show');
      insertLib(12, 'watching');
      insertEpisode(1200, 12, 1, 1, YESTERDAY);

      // show 13: watching but fully up to date (no next episode) -> excluded
      insertShow(13, 'Up To Date Show');
      insertLib(13, 'watching');
      insertEpisode(1300, 13, 1, 1, YESTERDAY);
      insertWatch(1300, 13, '2024-01-01 00:00:00');

      // show 14: watching but archived -> excluded even though it has a next episode
      insertShow(14, 'Archived Watching Show');
      insertLib(14, 'watching', 1);
      insertEpisode(1400, 14, 1, 1, YESTERDAY);

      // show 15: for_later status -> excluded regardless of episodes
      insertShow(15, 'For Later Show');
      insertLib(15, 'for_later');
      insertEpisode(1500, 15, 1, 1, YESTERDAY);

      const list = getWatchNextList();
      expect(list.map(r => r.show.tmdbId)).toEqual([10, 11, 12]);
      expect(list[0].next.tmdbId).toBe(1001);
      expect(list[0].lastWatchedAt).toBe('2024-06-01 00:00:00');
      expect(list[2].lastWatchedAt).toBeNull();
    });

    it('exposes computed progress (aired/watched) per item', () => {
      insertShow(16, 'Progress Show');
      insertLib(16, 'watching');
      insertEpisode(1600, 16, 1, 1, YESTERDAY); // aired, watched
      insertEpisode(1601, 16, 1, 2, YESTERDAY); // aired, unwatched -> next
      insertEpisode(1602, 16, 1, 3, TOMORROW); // unaired, not counted
      insertWatch(1600, 16, '2024-06-01 00:00:00');

      const list = getWatchNextList();
      const item = list.find(r => r.show.tmdbId === 16)!;
      expect(item.progress).toEqual({ airedCount: 2, watchedCount: 1, minutesLeft: 40, seasons: [{ seasonNumber: 1, cells: 'smu' }] });
    });

    it('exposes zero-watched progress for a never-started show', () => {
      insertShow(17, 'Never Started Show');
      insertLib(17, 'watching');
      insertEpisode(1700, 17, 1, 1, YESTERDAY);

      const list = getWatchNextList();
      const item = list.find(r => r.show.tmdbId === 17)!;
      expect(item.progress).toEqual({ airedCount: 1, watchedCount: 0, minutesLeft: 40, seasons: [{ seasonNumber: 1, cells: 'm' }] });
    });
  });

  describe('isWatchingAnything', () => {
    it('is true for a caught-up show, false for other statuses, archived shows and an empty library', () => {
      expect(isWatchingAnything()).toBe(false);
      insertShow(1);
      insertLib(1, 'for_later');
      insertShow(2);
      insertLib(2, 'watching', 1);
      expect(isWatchingAnything()).toBe(false);
      insertShow(3);
      insertEpisode(301, 3, 1, 1, YESTERDAY);
      insertLib(3, 'watching');
      insertWatch(301, 3, '2024-01-01 00:00:00');
      expect(getWatchNextList()).toEqual([]);
      expect(isWatchingAnything()).toBe(true);
    });
  });

  describe('getHomeQueue', () => {
    /** A show last watched `watchedDaysAgo` (null = never), whose next episode aired `airedDaysAgo`. */
    function seed(id: number, watchedDaysAgo: number | null, airedDaysAgo = 400, caughtUp = false): void {
      insertShow(id);
      insertLib(id, 'watching');
      insertEpisode(id * 10, id, 1, 1, offsetDate(-500));
      if (!caughtUp) insertEpisode(id * 10 + 1, id, 1, 2, offsetDate(-airedDaysAgo));
      if (watchedDaysAgo !== null) insertWatch(id * 10, id, `${offsetDate(-watchedDaysAgo)} 20:00:00`);
    }
    const ids = () => {
      const { now, other, unstarted } = getHomeQueue();
      return [now, other, unstarted].map(list => list.map(i => i.show.tmdbId));
    };

    it('proposes at most three shows and loses none of the others', () => {
      [1, 2, 3, 4, 5].forEach(d => seed(d, d));
      seed(9, null);
      expect(ids()).toEqual([[1, 2, 3], [4, 5], [9]]);
    });

    it('keeps day 14 and drops day 15, without filling the gap', () => {
      seed(1, 0);
      seed(2, 14);
      seed(3, 15);
      expect(ids()).toEqual([[1, 2], [3], []]);
    });

    it('counts from the latest check-in, so a month away changes nothing', () => {
      seed(1, 30);
      seed(2, 40);
      expect(ids()).toEqual([[1, 2], [], []]);
    });

    it('counts viewing of a show that is now caught up', () => {
      seed(1, 0, 0, true);
      seed(2, 20);
      expect(ids()).toEqual([[], [2], []]);
    });

    it('puts a new episode first, and a returning show after the active ones', () => {
      seed(1, 1);
      seed(2, 5, 2); // aired after the last watch
      seed(3, 200, 3); // back after a long break
      expect(ids()).toEqual([[2, 1, 3], [], []]);
    });

    it('does not take an old backlog for a new episode', () => {
      seed(1, 0);
      seed(2, 200, 100);
      expect(ids()).toEqual([[1], [2], []]);
    });

    it('never proposes a show that was never started', () => {
      seed(1, null, 1);
      expect(ids()).toEqual([[], [], [1]]);
    });
  });

  describe('getUpcoming', () => {
    it('orders by airDate asc then show name, flags season premieres, respects daysAhead window and archived exclusion', () => {
      insertShow(20, 'Zebra Show');
      insertLib(20, 'watching');
      insertEpisode(2000, 20, 1, 1, IN_50_DAYS); // season premiere

      insertShow(21, 'Alpha Show');
      insertLib(21, 'watching');
      insertEpisode(2100, 21, 1, 2, IN_50_DAYS); // same date as above, not premiere -> should sort before Zebra by name

      insertShow(22, 'Finished Show With New Season');
      insertLib(22, 'finished');
      insertEpisode(2200, 22, 3, 1, TOMORROW); // finished shows still surface new seasons

      // not aired-future: today's episode is not "future"
      insertShow(23, 'Today Show');
      insertLib(23, 'watching');
      insertEpisode(2300, 23, 1, 1, TODAY);

      // beyond daysAhead window (default 90)
      insertShow(24, 'Too Far Show');
      insertLib(24, 'watching');
      insertEpisode(2400, 24, 1, 1, IN_91_DAYS);

      // exactly at the boundary
      insertShow(25, 'Boundary Show');
      insertLib(25, 'watching');
      insertEpisode(2500, 25, 1, 1, IN_90_DAYS);

      // archived show excluded even though episode is upcoming
      insertShow(26, 'Archived Show');
      insertLib(26, 'watching', 1);
      insertEpisode(2600, 26, 1, 1, TOMORROW);

      const upcoming = getUpcoming();
      const ids = upcoming.map(r => r.episode.tmdbId);

      expect(ids).not.toContain(2300); // today, not future
      expect(ids).not.toContain(2400); // beyond window
      expect(ids).not.toContain(2600); // archived
      expect(ids).toContain(2200); // finished show still surfaces
      expect(ids).toContain(2500); // boundary inclusive

      // ordering: TOMORROW (2200) first, then IN_50_DAYS pair ordered by name (Alpha before Zebra), then boundary
      expect(ids.indexOf(2200)).toBeLessThan(ids.indexOf(2100));
      expect(ids.indexOf(2100)).toBeLessThan(ids.indexOf(2000));
      expect(ids.indexOf(2000)).toBeLessThan(ids.indexOf(2500));

      const zebra = upcoming.find(r => r.episode.tmdbId === 2000)!;
      const alpha = upcoming.find(r => r.episode.tmdbId === 2100)!;
      expect(zebra.isSeasonPremiere).toBe(true);
      expect(alpha.isSeasonPremiere).toBe(false);
    });

    it('respects a custom daysAhead value', () => {
      insertShow(30, 'Custom Window Show');
      insertLib(30, 'watching');
      insertEpisode(3000, 30, 1, 1, offsetDate(10));
      insertEpisode(3001, 30, 1, 2, offsetDate(20));

      const upcoming = getUpcoming(15);
      expect(upcoming.map(r => r.episode.tmdbId)).toEqual([3000]);
    });
  });

  describe('getLibraryGrouped', () => {
    it('splits stored "watching" into "watching" / "to_start" / "up_to_date" based on progress', () => {
      // watchedCount >= 1 but behind -> watching
      insertShow(40, 'Still Watching Show');
      insertLib(40, 'watching');
      insertEpisode(4000, 40, 1, 1, YESTERDAY);
      insertEpisode(4001, 40, 1, 2, YESTERDAY);
      insertWatch(4000, 40, '2024-01-01 00:00:00');

      // all aired episodes watched -> up_to_date
      insertShow(41, 'Caught Up Show');
      insertLib(41, 'watching');
      insertEpisode(4100, 41, 1, 1, YESTERDAY);
      insertWatch(4100, 41, '2024-01-01 00:00:00');

      // watching, never watched an episode -> to_start
      insertShow(46, 'Never Started Show');
      insertLib(46, 'watching');
      insertEpisode(4600, 46, 1, 1, YESTERDAY);

      const grouped = getLibraryGrouped();
      expect(grouped.watching.map(r => r.show.tmdbId)).toEqual([40]);
      expect(grouped.to_start.map(r => r.show.tmdbId)).toEqual([46]);
      expect(grouped.up_to_date.map(r => r.show.tmdbId)).toEqual([41]);
    });

    it('classifies a watching show with no aired episodes yet as to_start', () => {
      insertShow(47, 'Not Aired Yet Show');
      insertLib(47, 'watching');
      insertEpisode(4700, 47, 1, 1, TOMORROW); // unaired -> airedCount 0, watchedCount 0

      const grouped = getLibraryGrouped();
      expect(grouped.to_start.map(r => r.show.tmdbId)).toEqual([47]);
      expect(grouped.watching.map(r => r.show.tmdbId)).toEqual([]);
      expect(grouped.up_to_date.map(r => r.show.tmdbId)).toEqual([]);
    });

    it('maps stored for_later/finished/stopped to their own groups', () => {
      insertShow(42, 'For Later');
      insertLib(42, 'for_later');
      insertShow(43, 'Finished');
      insertLib(43, 'finished');
      insertShow(44, 'Stopped');
      insertLib(44, 'stopped');

      const grouped = getLibraryGrouped();
      expect(grouped.for_later.map(r => r.show.tmdbId)).toEqual([42]);
      expect(grouped.finished.map(r => r.show.tmdbId)).toEqual([43]);
      expect(grouped.stopped.map(r => r.show.tmdbId)).toEqual([44]);
    });

    it('puts a started show with episodes left into paused, out of watch-next', () => {
      insertShow(48, 'Paused');
      insertLib(48, 'paused');
      insertEpisode(4800, 48, 1, 1, YESTERDAY);
      insertEpisode(4801, 48, 1, 2, YESTERDAY);
      insertWatch(4800, 48, '2024-01-01 00:00:00');

      const grouped = getLibraryGrouped();
      expect(grouped.paused.map(r => r.show.tmdbId)).toEqual([48]);
      expect(grouped.watching).toEqual([]);
      expect(getWatchNextList()).toEqual([]);
    });

    it('still includes archived shows under their stored group (archived only suppresses watch-next/upcoming)', () => {
      insertShow(45, 'Archived But Grouped');
      insertLib(45, 'stopped', 1); // archived=1

      const grouped = getLibraryGrouped();
      expect(grouped.stopped.map(r => r.show.tmdbId)).toEqual([45]);
    });
  });

  describe('libraryGroupFor', () => {
    it('classifies stored "watching" by progress: up_to_date > to_start > watching', () => {
      expect(libraryGroupFor('watching', { upToDate: true, watchedCount: 5 })).toBe('up_to_date');
      expect(libraryGroupFor('watching', { upToDate: false, watchedCount: 0 })).toBe('to_start');
      expect(libraryGroupFor('watching', { upToDate: false, watchedCount: 1 })).toBe('watching');
    });

    it('maps non-watching stored statuses straight through', () => {
      expect(libraryGroupFor('for_later', { upToDate: false, watchedCount: 0 })).toBe('for_later');
      expect(libraryGroupFor('finished', { upToDate: true, watchedCount: 10 })).toBe('finished');
      expect(libraryGroupFor('stopped', { upToDate: false, watchedCount: 3 })).toBe('stopped');
    });
  });
});
