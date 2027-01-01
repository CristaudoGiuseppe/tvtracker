import { describe, it, expect } from 'vitest';
import { countCells, seasonProgress, seasonCells, minutesLeft, firstMissing } from '../src/lib/season-progress';

const TODAY = '2026-07-09';

describe('seasonProgress', () => {
  it('is empty for a season with no episodes', () => {
    expect(seasonProgress([], TODAY)).toEqual({ airedCount: 0, watchedCount: 0 });
  });

  it('counts only aired episodes as aired (airDate <= today)', () => {
    const eps = [
      { airDate: '2026-07-01', watched: false }, // aired
      { airDate: '2026-07-09', watched: false }, // aired (today, inclusive)
      { airDate: '2026-07-10', watched: false }, // future
      { airDate: null, watched: false }, // undated
    ];
    expect(seasonProgress(eps, TODAY)).toEqual({ airedCount: 2, watchedCount: 0 });
  });

  it('counts watched only among aired episodes', () => {
    const eps = [
      { airDate: '2026-07-01', watched: true }, // aired + watched
      { airDate: '2026-07-02', watched: false }, // aired, unwatched
      { airDate: '2026-07-20', watched: true }, // future but flagged watched -> ignored
    ];
    expect(seasonProgress(eps, TODAY)).toEqual({ airedCount: 2, watchedCount: 1 });
  });

  it('reports a fully-watched aired season', () => {
    const eps = [
      { airDate: '2026-06-01', watched: true },
      { airDate: '2026-06-08', watched: true },
    ];
    expect(seasonProgress(eps, TODAY)).toEqual({ airedCount: 2, watchedCount: 2 });
  });

  it('treats a season of only future episodes as nothing aired', () => {
    const eps = [
      { airDate: '2026-08-01', watched: false },
      { airDate: '2026-08-08', watched: false },
    ];
    expect(seasonProgress(eps, TODAY)).toEqual({ airedCount: 0, watchedCount: 0 });
  });
});

describe('seasonCells', () => {
  const ep = (seasonNumber: number, episodeNumber: number, airDate: string | null, watched = false) =>
    ({ seasonNumber, episodeNumber, airDate, watched });

  it('marks seen, missing and unaired per episode, ordered, without specials', () => {
    const eps = [
      ep(2, 2, '2026-07-10'),
      ep(2, 1, '2026-07-09'),
      ep(1, 3, '2026-01-03', true),
      ep(1, 1, '2026-01-01', true),
      ep(1, 2, '2026-01-02'),
      ep(0, 1, '2026-01-01'),
    ];
    expect(seasonCells(eps, TODAY)).toEqual([
      { seasonNumber: 1, cells: 'sms' },
      { seasonNumber: 2, cells: 'mu' },
    ]);
  });

  it('treats an undated episode as unaired unless it was seen', () => {
    expect(seasonCells([ep(1, 1, null), ep(1, 2, null, true)], TODAY)).toEqual([{ seasonNumber: 1, cells: 'us' }]);
  });

  it('is empty when there are only specials', () => {
    expect(seasonCells([ep(0, 1, '2026-01-01')], TODAY)).toEqual([]);
  });
});

describe('firstMissing', () => {
  it('finds the skipped episode before later gaps', () => {
    expect(firstMissing([{ seasonNumber: 1, cells: 'ss' }, { seasonNumber: 3, cells: 'sms' }, { seasonNumber: 4, cells: 'mm' }]))
      .toEqual({ seasonNumber: 3, index: 1 });
  });

  it('is null when nothing aired is missing', () => {
    expect(firstMissing([{ seasonNumber: 1, cells: 'ssu' }])).toBeNull();
    expect(firstMissing([])).toBeNull();
  });
});

describe('minutesLeft', () => {
  it('sums aired unseen regular episodes, using the fallback for unknown runtimes', () => {
    const e = (seasonNumber: number, airDate: string | null, watched: boolean, runtime: number | null) =>
      ({ seasonNumber, airDate, watched, runtime });
    expect(
      minutesLeft(
        [
          e(1, '2026-01-01', false, 50),
          e(1, '2026-01-02', false, null), // fallback
          e(1, '2026-01-03', true, 50), // seen
          e(1, '2026-08-01', false, 50), // unaired
          e(0, '2026-01-01', false, 50), // special
        ],
        TODAY,
        24,
      ),
    ).toBe(74);
  });
});

describe('countCells', () => {
  it('adds up one state across seasons', () => {
    const seasons = [
      { seasonNumber: 1, cells: 'sssm' },
      { seasonNumber: 2, cells: 'mmuu' },
    ];
    expect([countCells(seasons, 's'), countCells(seasons, 'm'), countCells(seasons, 'u')]).toEqual([3, 3, 2]);
    expect(countCells([], 'm')).toBe(0);
  });
});
