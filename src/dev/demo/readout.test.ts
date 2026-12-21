import { gameState, type RoundEvent } from '@/domain';
import type { SensorEvent } from '@/round/simulator';
import { simulatedRound } from '@/round/simulator/autoplay';

import { demoReadout } from './readout';

const round = simulatedRound(1, 3);
const [a, b] = round.balls;

function game(events: (SensorEvent | { type: 'playerNamed'; ball: string; name: string })[]) {
  return gameState(
    round,
    events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
    { strokeCap: 9 },
  );
}

describe('the demo readout', () => {
  it('shows the hole, who is up by colour, and their strokes on this hole', () => {
    const playing = game([
      { type: 'ballAtTee', hole: 1, ball: a.id },
      { type: 'stroke', hole: 1, ball: a.id },
      { type: 'stroke', hole: 1, ball: a.id },
    ]);
    expect(demoReadout(playing, false)).toEqual({
      hole: 1,
      up: a.colorName,
      strokes: 2,
      autoplay: false,
    });
  });

  it('names the ball that is up as the app does, once a name is typed', () => {
    const next = game([
      { type: 'playerNamed', ball: b.id, name: 'Sam' },
      { type: 'ballAtTee', hole: 1, ball: a.id },
      { type: 'ballHoled', hole: 1, ball: a.id },
    ]);
    expect(demoReadout(next, true)).toEqual({ hole: 1, up: 'Sam', strokes: 0, autoplay: true });
  });

  it('is empty without a round', () => {
    expect(demoReadout(null, false)).toEqual({ hole: null, up: null, strokes: 0, autoplay: false });
  });
});
