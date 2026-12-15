import type { FinishedRound, PhoneRound } from '@/stats/types';

import { easeOutQuart } from './count-up';
import { statsHistory, statsView, type RailRowView } from './stats-view';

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
  it('words the three numbers and keeps them countable', () => {
    const { cells } = statsView(history, 'today', NOW);
    expect(cells.map((c) => [c.label, c.format(c.value), c.large])).toEqual([
      ['rounds', '2', false],
      ['avg vs par', '+3.4', true],
      ['aces', '1', false],
    ]);
    expect(cells.map((c) => c.accessibilityLabel)).toEqual([
      '2 rounds',
      'Average 3.4 over par',
      '1 ace',
    ]);
  });

  it('marks places: numbers, a dot for a tie, your group in a pill or a node', () => {
    const view = statsView(history, 'today', NOW);
    expect(rows(view).map((r) => r.mark)).toEqual([
      { kind: 'number', text: '1' },
      { kind: 'dot' },
      { kind: 'number', text: '3' },
      { kind: 'number', text: '4' },
      { kind: 'number', text: '5' },
      { kind: 'pill', text: '7' },
      { kind: 'pill', text: '8' },
    ]);
  });

  it('gives each row its ball’s light colour, initial, score and words', () => {
    const [first, , , , , you] = rows(statsView(history, 'today', NOW));
    expect(first).toMatchObject({ fill: '#F28A84', initial: 'P', score: '−2', crown: true });
    expect(you).toMatchObject({ name: 'Mees (you)', fill: '#6EB0F5', initial: 'M', score: '+6' });
    expect(you.accessibilityLabel).toBe('Place 7, Mees (you), 6 over par, your group');
    expect(first.accessibilityLabel).toBe('Place 1, Player 0, 2 under par');
  });

  it('says how many players a stretch stands for', () => {
    const more = statsView(history, 'today', NOW).rail.find((r) => r.kind === 'more');
    expect(more).toMatchObject({ text: '+1', tail: false, accessibilityLabel: '1 more player' });
  });

  it('says when nobody finished a round in the period', () => {
    const view = statsView({ rounds: [] }, 'today', NOW);
    expect(view.empty).toBe('No rounds finished yet today.');
    expect(view.cells.map((c) => c.format(c.value))).toEqual(['0', '0.0', '0']);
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
