import { describe, it, expect } from 'vitest';
import { groupUpcoming } from '../src/lib/upcoming-groups';
import type { getUpcoming } from '../src/lib/watch-next';

type Item = ReturnType<typeof getUpcoming>[number];

function item(show: number, date: string, season: number, number: number, name: string | null = `Episodio ${number}`): Item {
  return {
    show: { tmdbId: show, name: `Serie ${show}` },
    episode: { tmdbId: show * 10_000 + season * 100 + number, seasonNumber: season, episodeNumber: number, name, airDate: date },
    isSeasonPremiere: number === 1,
  } as Item;
}

/** The parts of a row that the screen prints, compact enough to compare. */
function compact(items: Item[]) {
  return groupUpcoming(items).map((g) => ({
    date: g.date,
    rows: g.rows.map((r) => `${r.show.tmdbId} S${r.seasonNumber} E${r.from}-${r.to} x${r.count}`),
  }));
}

describe('groupUpcoming', () => {
  it('is empty without episodes', () => {
    expect(groupUpcoming([])).toEqual([]);
  });

  it('keeps the name of a single episode', () => {
    const [group] = groupUpcoming([item(1, '2027-01-03', 4, 7, 'Il bosco')]);
    expect(group.rows[0]).toMatchObject({ from: 7, to: 7, count: 1, name: 'Il bosco', isSeasonPremiere: false });
  });

  it('merges consecutive episodes of one season on one day, without a name', () => {
    const [group] = groupUpcoming([1, 2, 3].map((n) => item(1, '2027-01-14', 2, n)));
    expect(group.rows).toHaveLength(1);
    expect(group.rows[0]).toMatchObject({ seasonNumber: 2, from: 1, to: 3, count: 3, name: null, isSeasonPremiere: true });
  });

  it('merges episodes that arrive out of order', () => {
    expect(compact([3, 1, 2].map((n) => item(1, '2027-01-14', 2, n)))).toEqual([
      { date: '2027-01-14', rows: ['1 S2 E1-3 x3'] },
    ]);
  });

  it('starts a new row at a gap in the numbering', () => {
    expect(compact([1, 2, 4].map((n) => item(1, '2027-01-14', 2, n)))).toEqual([
      { date: '2027-01-14', rows: ['1 S2 E1-2 x2', '1 S2 E4-4 x1'] },
    ]);
  });

  it('starts a new row at another season, even when the numbers continue', () => {
    expect(compact([item(1, '2027-01-14', 1, 1), item(1, '2027-01-14', 2, 2)])).toEqual([
      { date: '2027-01-14', rows: ['1 S1 E1-1 x1', '1 S2 E2-2 x1'] },
    ]);
  });

  it('never merges across shows or days, and keeps their order', () => {
    expect(
      compact([
        item(2, '2027-01-07', 1, 1),
        item(1, '2027-01-07', 1, 2),
        item(1, '2027-01-08', 1, 3),
      ]),
    ).toEqual([
      { date: '2027-01-07', rows: ['2 S1 E1-1 x1', '1 S1 E2-2 x1'] },
      { date: '2027-01-08', rows: ['1 S1 E3-3 x1'] },
    ]);
  });

  it('does not call the first special a new season', () => {
    const [group] = groupUpcoming([item(1, '2027-01-27', 0, 1)]);
    expect(group.rows[0].isSeasonPremiere).toBe(false);
  });
});
