import { gameState } from './game-state';
import { outcomeOf, resultsPlayers, type ResultsPlayer } from './results';
import type { Round, RoundEvent } from './types';

const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: { holes: [{ number: 1, par: 3 }] },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
  ],
};

type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

function played(strokes: { blue: number; red: number }) {
  const events: Unsequenced[] = [
    { type: 'playerNamed', ball: 'blue', name: 'mike' },
    { type: 'playerNamed', ball: 'red', name: 'Brittany' },
  ];
  for (const ball of ['blue', 'red'] as const) {
    for (let s = 0; s < strokes[ball]; s++) events.push({ type: 'stroke', hole: 1, ball });
    events.push({ type: 'ballHoled', hole: 1, ball });
  }
  const sequenced = events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
  return gameState(round, sequenced, { strokeCap: 9 });
}

const player = (place: number, name: string): ResultsPlayer => ({
  ball: name.toLowerCase(),
  name,
  initial: name[0],
  fill: '#fff',
  place,
  total: 20 + place,
  vsPar: place,
  you: false,
});

describe('resultsPlayers', () => {
  it('come best first, with their initial and who you are', () => {
    const players = resultsPlayers(played({ blue: 4, red: 2 }), round, 'blue');
    expect(players.map((p) => [p.name, p.place, p.total, p.vsPar, p.you])).toEqual([
      ['Brittany', 1, 2, -1, false],
      ['mike', 2, 4, 1, true],
    ]);
    expect(players[1].initial).toBe('M');
  });

  it('share a place when tied', () => {
    const players = resultsPlayers(played({ blue: 3, red: 3 }), round, null);
    expect(players.map((p) => p.place)).toEqual([1, 1]);
  });
});

describe('outcomeOf', () => {
  it('names a single winner', () => {
    expect(outcomeOf([player(1, 'Mike'), player(2, 'Jess')])).toEqual({
      kind: 'winner',
      name: 'Mike',
    });
  });

  it('calls a shared first place a tie', () => {
    expect(outcomeOf([player(1, 'A'), player(1, 'B'), player(1, 'C')])).toEqual({ kind: 'tie' });
  });
});
