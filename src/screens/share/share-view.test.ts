import { gameState, type Round, type RoundEvent } from '@/domain';
import { venues } from '@/venue/venues';

import { rowSum, shareDate, shareView } from './share-view';

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

const colours = ['Blue', 'Red', 'Pink'];
const names = ['Mike', 'Brittany', 'Kaitlyn'];
const NOW = new Date(2026, 11, 8);

/** A finished round: `cards[ball][hole]` strokes, everyone named. */
function finished(cards: number[][], named = names) {
  const round: Round = {
    joinCode: '1234',
    course: { holes: cards[0].map((_, i) => ({ number: i + 1, par: 3 })) },
    balls: colours.slice(0, cards.length).map((c) => ({ id: c.toLowerCase(), colorName: c })),
  };
  const events: Unsequenced[] = [];
  round.balls.forEach((b, i) => events.push({ type: 'playerNamed', ball: b.id, name: named[i] }));
  cards[0].forEach((_, h) => {
    round.balls.forEach((b, i) => {
      for (let s = 0; s < cards[i][h]; s++)
        events.push({ type: 'stroke', hole: h + 1, ball: b.id });
      events.push({ type: 'ballHoled', hole: h + 1, ball: b.id });
    });
  });
  const sequenced = events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
  return { round, game: gameState(round, sequenced, { strokeCap: 9 }) };
}

describe('Share', () => {
  it('dates the card like the walkthrough', () => {
    expect(shareDate(NOW)).toBe('Tue, Dec 8');
  });

  it('lists the players best first, the winner marked, and words the totals card', () => {
    const { round, game } = finished([
      [3, 4, 3],
      [2, 3, 3],
    ]);
    const view = shareView(game, round, 'blue', venues.cync, NOW);
    expect(view.headline).toBe('Brittany takes it!');
    expect(view.rows.map((r) => [r.place, r.name, r.total, r.winner, r.you])).toEqual([
      [1, 'Brittany', 8, true, false],
      [2, 'Mike', 10, false, true],
    ]);
    expect(view.totalsLine).toBe('3 holes · 2 players');
    expect(view.photoLine).toBe('Tue, Dec 8 · 3 holes');
  });

  it('writes the share text with the venue’s app name', () => {
    const { round, game } = finished([
      [3, 3],
      [2, 2],
    ]);
    expect(shareView(game, round, null, venues.cync, NOW).text).toBe(
      '\u{1F3C6} Brittany takes it! (CYNC Minigolf, 2 holes)\n1. Brittany 4\n2. Mike 6',
    );
    expect(shareView(game, round, null, venues.tapins, NOW).text).toContain(
      '(Tap Ins at the Greenhouse, 2 holes)',
    );
    expect(shareView(game, round, null, venues.par, NOW).brand).toBe('MINIGOLF');
  });

  it('shrinks a long headline and says a tie', () => {
    const tie = finished([
      [3, 3],
      [3, 3],
    ]);
    expect(shareView(tie.game, tie.round, null, venues.cync, NOW).headline).toBe('It’s a tie!');
    const long = finished(
      [
        [2, 2],
        [3, 3],
      ],
      ['Alexandrina', 'Bo'],
    );
    expect(shareView(long.game, long.round, null, venues.cync, NOW).headlineSize).toBe('small');
  });

  it('marks a hole in one on the grid', () => {
    const { round, game } = finished([
      [1, 3],
      [2, 2],
    ]);
    const mike = shareView(game, round, null, venues.cync, NOW).rows.find((r) => r.name === 'Mike');
    expect(mike?.cells).toEqual([
      { strokes: 1, holeInOne: true },
      { strokes: 3, holeInOne: false },
    ]);
  });

  it('splits 18 holes into out and in, and keeps 9 in one big table', () => {
    const eighteen = finished([Array.from({ length: 18 }, (_, i) => (i < 9 ? 2 : 3))]);
    const view = shareView(eighteen.game, eighteen.round, null, venues.cync, NOW);
    expect(view.tables.map((t) => [t.holes[0], t.holes.length, t.last, t.big])).toEqual([
      [1, 9, false, false],
      [10, 9, true, false],
    ]);
    expect(view.tables.map((t) => rowSum(view.rows[0], t))).toEqual([18, 45]);

    const nine = finished([Array.from({ length: 9 }, () => 3)]);
    const small = shareView(nine.game, nine.round, null, venues.cync, NOW);
    expect(small.tables).toHaveLength(1);
    expect(small.tables[0].big).toBe(true);
  });
});
