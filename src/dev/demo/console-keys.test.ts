import { gameState, type RoundEvent } from '@/domain';
import { simulatedRound } from '@/round/simulator/autoplay';

import { consoleKeys, skipToRoundPlan, type PhoneState } from './console-keys';

const round = simulatedRound(1, 3);
const [a, b] = round.balls.map((ball) => ball.id);
type Unsequenced = RoundEvent extends infer E
  ? E extends unknown
    ? Omit<E, 'seq'>
    : never
  : never;

function phone(unsequenced: Unsequenced[], more: Partial<PhoneState> = {}): PhoneState {
  const events = unsequenced.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent);
  return {
    joinStatus: 'joined',
    joinCode: round.joinCode,
    round,
    game: gameState(round, events, { strokeCap: 9 }),
    events,
    enteredRound: true,
    strokeCap: 9,
    autoplay: false,
    ...more,
  };
}

const enabledKeys = (state: PhoneState) =>
  Object.entries(consoleKeys(state).enabled)
    .filter(([, on]) => on)
    .map(([key]) => key);

describe('the console keys', () => {
  it('before the round: the first ball on tee 1, and the round keys', () => {
    const keys = consoleKeys(phone([]));
    expect(keys.events.tee).toEqual([{ type: 'ballAtTee', hole: 1, ball: a }]);
    expect(enabledKeys(phone([]))).toEqual(['tee', 'autoplay', 'finish', 'ballsReturned']);
  });

  it('mid-round: every ball key for the ball that is up, and Undo', () => {
    const teed = phone([
      { type: 'ballAtTee', hole: 1, ball: a },
      { type: 'ballHoled', hole: 1, ball: a },
    ]);
    const keys = consoleKeys(teed);
    expect(keys.events.tee).toEqual([{ type: 'ballAtTee', hole: 1, ball: b }]);
    expect(keys.events.stroke).toEqual([{ type: 'stroke', hole: 1, ball: b }]);
    expect(keys.events.holed).toEqual([{ type: 'ballHoled', hole: 1, ball: b }]);
    expect(enabledKeys(teed)).toEqual([
      'tee',
      'stroke',
      'holed',
      'undo',
      'autoplay',
      'finish',
      'ballsReturned',
    ]);
  });

  it('while autoplay is on, only Autoplay and the round keys', () => {
    const playing = phone([{ type: 'ballAtTee', hole: 1, ball: a }], { autoplay: true });
    expect(enabledKeys(playing)).toEqual(['autoplay', 'finish', 'ballsReturned']);
  });

  it('finishes at once in the round, enters first before it, and not at all without one', () => {
    expect(consoleKeys(phone([])).finish).toBe('now');
    expect(consoleKeys(phone([], { enteredRound: false })).finish).toBe('enterFirst');
    const join = phone([], { joinStatus: 'idle', round: null, game: null });
    expect(consoleKeys(join).finish).toBe('none');
    expect(enabledKeys(join)).toEqual([]);
  });

  it('after the last turn only Balls returned; after the desk ends it, nothing', () => {
    const done = phone([], { game: { ...phone([]).game!, status: 'ended' } });
    expect(enabledKeys(done)).toEqual(['ballsReturned']);
    expect(enabledKeys(phone([{ type: 'roundEnded' }]))).toEqual([]);
  });

  it('Skip to round joins the receipt’s round, goes on in it, and does nothing on the round', () => {
    const away = phone([], { enteredRound: false });
    const join = phone([], { joinStatus: 'idle', joinCode: null, round: null, game: null });
    expect(skipToRoundPlan(join, '1234')).toBe('join');
    expect(skipToRoundPlan(away, round.joinCode)).toBe('enter');
    expect(skipToRoundPlan(away, '9999')).toBe('join');
    expect(skipToRoundPlan(join, null)).toBe('none');
    expect(skipToRoundPlan(phone([]), '9999')).toBe('none');
  });
});
