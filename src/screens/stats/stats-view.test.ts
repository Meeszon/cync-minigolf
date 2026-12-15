import type { FinishedRound, PhoneRound } from '@/stats/types';

import { easeOutQuart } from './count-up';
import { openingPeriod, statsHistory, statsView, type RailRowView } from './stats-view';

const NOW = new Date(2026, 11, 14, 20, 0).getTime();
const HOUR = 60 * 60 * 1000;

const venue: FinishedRound = {
  id: 'v',
  endedAt: NOW - 2 * HOUR,
  players: [-2, -2, 1, 3, 4, 5, 8].map((vsPar, i) => ({
    name: `Player ${i}`,
    color: 'Red',
    vsPar,
    holesInOne: i === 0 ? 1 : 0,
  })),
};

const mine: PhoneRound = {
  id: 'mine',
  venueId: 'cync',
  joinCode: '4821',
  endedAt: NOW - HOUR,
  players: [
    { name: 'Mees', color: 'Blue', vsPar: 6, holesInOne: 0, you: true },
    { name: 'Sam', color: 'Green', vsPar: 8, holesInOne: 0 },
  ],
};

const history = { rounds: [venue, mine], yourGroup: mine.id };
const rows = (view: ReturnType<typeof statsView>) =>
  view.rail.filter((r): r is RailRowView => r.kind === 'player');

describe('statsView', () => {
  const shown = (c: { value: number | null; format: (v: number) => string }) =>
    c.value === null ? null : c.format(c.value);

  it('words the three numbers and keeps them countable', () => {
    const { cells } = statsView(history, 'today', NOW);
    expect(cells.map((c) => [c.label, shown(c), c.large])).toEqual([
      ['rounds', '2', false],
      ['avg vs par', '+3.4', true],
      ['ace', '1', false],
    ]);
    expect(cells.map((c) => c.accessibilityLabel)).toEqual([
      '2 rounds',
      '3.4 strokes over par on average',
      '1 ace',
    ]);
  });

  it('says big counts in full and names a single round', () => {
    const one = { rounds: [{ ...venue, players: venue.players.slice(0, 1) }] };
    const { cells } = statsView(one, 'today', NOW);
    expect([cells[0].label, cells[0].accessibilityLabel]).toEqual(['round', '1 round']);
    expect(cells[1].accessibilityLabel).toBe('2 strokes under par on average');
    const many = {
      rounds: Array.from({ length: 12345 }, (_, i) => ({ ...one.rounds[0], id: `${i}` })),
    };
    const [rounds] = statsView(many, 'today', NOW).cells;
    expect([shown(rounds), rounds.accessibilityLabel]).toEqual(['12.3k', '12,345 rounds']);
  });

  it('marks places: the same number for a tie, your group’s in a pill', () => {
    const view = statsView(history, 'today', NOW);
    expect(rows(view).map((r) => r.mark)).toEqual([
      { kind: 'number', text: '1' },
      { kind: 'number', text: '1' },
      { kind: 'number', text: '3' },
      { kind: 'number', text: '4' },
      { kind: 'number', text: '5' },
      { kind: 'pill', text: '7' },
      { kind: 'pill', text: '8' },
    ]);
    expect(rows(view).map((r) => r.crown)).toEqual([true, true, false, false, false, false, false]);
  });

  it('gives each row its ball’s light colour, initial, score and words', () => {
    const [first, , , , , you] = rows(statsView(history, 'today', NOW));
    expect(first).toMatchObject({ fill: '#F28A84', initial: 'P', score: '−2', crown: true });
    expect(you).toMatchObject({ name: 'Mees', you: '(you)', fill: '#6EB0F5', initial: 'M' });
    expect(you.score).toBe('+6');
    expect(you.accessibilityLabel).toBe('Place 7, Mees (you), 6 strokes over par, your group');
    expect(first.accessibilityLabel).toBe('Place 1, tied, Player 0, 2 strokes under par');
  });

  it('says how many players a stretch stands for', () => {
    const more = statsView(history, 'today', NOW).rail.find((r) => r.kind === 'more');
    expect(more).toMatchObject({
      text: '+1',
      tail: false,
      accessibilityLabel: '1 more player',
      accessibilityHint: 'Shows the next 1',
    });
  });

  it('never shortens a place, however far down your group finished', () => {
    const crowd = { ...venue, players: Array.from({ length: 1300 }, () => venue.players[0]) };
    const [you] = rows(
      statsView({ rounds: [crowd, mine], yourGroup: mine.id }, 'today', NOW),
    ).filter((r) => r.you);
    expect(you.mark).toEqual({ kind: 'pill', text: '1,301' });
  });

  it('says when nobody finished a round in the period, with no average', () => {
    const view = statsView({ rounds: [] }, 'today', NOW);
    expect(view.empty).toBe('No rounds finished yet today.');
    expect(view.cells.map(shown)).toEqual(['0', null, '0']);
    expect(view.cells[1].accessibilityLabel).toBe('No average score yet');
  });

  it('counts only the course shown', () => {
    const fern = { ...venue, id: 'f', courseId: 'fern' };
    const slate = { ...mine, id: 's', courseId: 'slate' };
    const both = { rounds: [fern, slate], yourGroup: 's' };
    expect(rows(statsView(both, 'today', NOW, 'slate')).map((r) => r.name)).toEqual([
      'Mees',
      'Sam',
    ]);
    expect(statsView(both, 'today', NOW, 'fern').cells[0].value).toBe(1);
  });
});

describe('openingPeriod', () => {
  it('opens on today, or the first longer period with a round in it', () => {
    const lastWeek = { ...venue, endedAt: NOW - 3 * 24 * HOUR };
    expect(openingPeriod({ rounds: [venue] }, NOW)).toBe('today');
    expect(openingPeriod({ rounds: [lastWeek] }, NOW)).toBe('week');
    expect(openingPeriod({ rounds: [] }, NOW)).toBe('today');
    expect(openingPeriod({ rounds: [{ ...venue, courseId: 'fern' }] }, NOW, 'slate')).toBe('today');
  });
});

describe('statsHistory', () => {
  it('adds this phone’s rounds at this venue, the last one as your group', () => {
    const elsewhere = { ...mine, id: 'par', venueId: 'par', endedAt: NOW - HOUR / 2 };
    const earlier = { ...mine, id: 'earlier', endedAt: NOW - 3 * HOUR };
    const { rounds, yourGroup } = statsHistory([venue], 'cync', NOW, [earlier, mine, elsewhere]);
    expect(yourGroup).toBe('mine');
    expect(rounds.map((r) => r.id)).toEqual(expect.arrayContaining(['v', 'mine', 'earlier']));
    expect(rounds.map((r) => r.id)).not.toContain('par');
  });

  it('has no group before this phone has finished a round here', () => {
    expect(statsHistory([venue], 'cync', NOW, []).yourGroup).toBeUndefined();
  });
});

describe('easeOutQuart', () => {
  it('runs from 0 to 1, fast first', () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(0.5)).toBeCloseTo(0.9375);
  });
});
