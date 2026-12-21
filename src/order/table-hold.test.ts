import type { RoundEvent } from '@/domain';

import { NO_STANDING, holdTable, standingOf } from './table-hold';
import type { TableMark } from './types';

let seq = 0;
const sensed = (type: 'ballAtTee' | 'stroke' | 'ballHoled', ball: string, hole: number) =>
  ({ type, ball, hole, seq: ++seq }) as RoundEvent;
const tee = (ball: string, hole: number) => sensed('ballAtTee', ball, hole);
const joined: RoundEvent = { type: 'playerJoined', ball: 'red', seq: 0 };

const mark = (events: RoundEvent[]): TableMark => ({
  at: 5,
  ...standingOf({ round: { id: 'round-1' }, events }),
});
const at = (events: RoundEvent[], claimedBall: string | null = 'red', roundId = 'round-1') => ({
  round: { id: roundId },
  events,
  claimedBall,
});

describe('holding a table', () => {
  const played = [tee('red', 4), tee('blue', 4)];

  it('holds on the hole it was set at and lets go on the next tee', () => {
    const set = mark(played);
    const same = [...played, sensed('stroke', 'red', 4), tee('red', 4)];
    expect(holdTable(set, at(same))).toBe(set);
    expect(holdTable(set, at([...same, tee('red', 5)]))).toBeNull();
  });

  it('waits for this phone’s own ball', () => {
    const set = mark(played);
    expect(holdTable(set, at([...played, tee('blue', 5)]))).toBe(set);
  });

  it('follows the group without a ball', () => {
    const set = mark(played);
    expect(holdTable(set, at(played, null))).toBe(set);
    expect(holdTable(set, at([...played, tee('blue', 5)], null))).toBeNull();
  });

  it('takes a ball on the tee, not a stroke or a fixed score', () => {
    const set = mark(played);
    const fix: RoundEvent = { type: 'scoreFixed', ball: 'red', hole: 9, strokes: 2, seq: ++seq };
    expect(holdTable(set, at([...played, sensed('stroke', 'red', 5), fix]))).toBe(set);
  });

  it('lets go on the first tee when set before the round started', () => {
    const set = mark([joined]);
    expect(holdTable(set, at([joined]))).toBe(set);
    expect(holdTable(set, at([joined, tee('red', 1)]))).toBeNull();
  });

  it('is not let go by the replay after a relaunch, only by a tee missed meanwhile', () => {
    const set = mark(played);
    expect(holdTable(set, at([]))).toBe(set);
    expect(holdTable(set, at(played))).toBe(set);
    expect(holdTable(set, at([...played, tee('red', 5)]))).toBeNull();
  });

  it('set before the round is back, starts from where the replay ends', () => {
    const set: TableMark = { at: 5, ...NO_STANDING };
    const next = holdTable(set, at(played));
    expect(next).toEqual({ at: 5, roundId: 'round-1', holes: { red: 4, blue: 4 } });
    expect(holdTable(next!, at(played))).toBe(next);
    expect(holdTable(next!, at([...played, tee('red', 5)]))).toBeNull();
  });

  it('lets go on the first tee of a new round, also on the same receipt', () => {
    const next = holdTable(mark(played), at([joined], 'red', 'round-2'));
    expect(next).toMatchObject({ roundId: 'round-2', holes: {} });
    expect(holdTable(next!, at([joined, tee('red', 1)], 'red', 'round-2'))).toBeNull();
  });
});
