import { motion } from '@/theme/motion';

import { roundBeat, type HapticFrame } from './use-round-haptics';

const live = (patch: Partial<HapticFrame> = {}): HapticFrame => ({
  phase: 'live',
  hole: 1,
  live: 'b',
  onTee: true,
  ...patch,
});
const waiting = (patch: Partial<HapticFrame> = {}) => live({ onTee: false, ...patch });

describe('roundBeat', () => {
  it('taps as the first ball lands on the tee, harder if it is yours', () => {
    const wait: HapticFrame = { phase: 'wait', hole: 1, live: null, onTee: false };
    const landing = live({ phase: 'landing', live: 'a' });
    const delay = motion.start.roll + motion.dial.travel;
    expect(roundBeat(wait, landing, 'b', motion, false)).toEqual({ haptic: 'landing', delay });
    expect(roundBeat(wait, landing, 'a', motion, false)).toEqual({ haptic: 'yourTurn', delay });
    expect(roundBeat(wait, landing, null, motion, true)).toEqual({ haptic: 'landing', delay: 0 });
  });

  it('stays quiet while the app waits for the next ball on the tee, even if it is yours', () => {
    const before = live({ live: 'a' });
    expect(roundBeat(before, waiting({ live: 'c' }), 'b', motion, false)).toBeNull();
    expect(roundBeat(before, waiting(), 'b', motion, false)).toBeNull();
  });

  it("taps softly as anyone else's ball lands in the spot after the tee", () => {
    const turn = { haptic: 'turn', delay: motion.dial.travel };
    expect(roundBeat(waiting({ live: 'c' }), live({ live: 'c' }), 'b', motion, false)).toEqual(
      turn,
    );
    // Another ball put down while waiting.
    expect(roundBeat(waiting({ live: 'c' }), live({ live: 'a' }), 'b', motion, false)).toEqual(
      turn,
    );
    // Put down early: straight in as the ball before it finishes.
    expect(roundBeat(live({ live: 'a' }), live({ live: 'c' }), 'b', motion, false)).toEqual(turn);
    expect(roundBeat(waiting({ live: 'c' }), live({ live: 'c' }), null, motion, true)).toEqual({
      haptic: 'turn',
      delay: 0,
    });
  });

  it('thuds as your ball lands in the spot after the tee, not when you are named', () => {
    expect(roundBeat(live({ live: 'a' }), waiting(), 'b', motion, false)).toBeNull();
    expect(roundBeat(waiting(), live(), 'b', motion, false)).toEqual({
      haptic: 'yourTurn',
      delay: motion.dial.travel,
    });
    expect(roundBeat(waiting({ live: 'c' }), live(), 'b', motion, false)?.haptic).toBe('yourTurn');
    expect(roundBeat(waiting(), live(), 'b', motion, true)).toEqual({
      haptic: 'yourTurn',
      delay: 0,
    });
  });

  it('ticks as the nav number rolls to a new hole; its first ball lands later on its own', () => {
    const before = live({ live: 'c' });
    const next = waiting({ hole: 2, live: 'a' });
    expect(roundBeat(before, next, 'a', motion, false)).toEqual({
      haptic: 'newHole',
      delay: motion.navRing.number,
    });
    expect(roundBeat(next, live({ hole: 2, live: 'a' }), 'a', motion, false)?.haptic).toBe(
      'yourTurn',
    );
    // A ball put down early on the next hole's tee comes with the hole: your turn wins.
    expect(roundBeat(before, live({ hole: 2, live: 'a' }), 'a', motion, false)?.haptic).toBe(
      'yourTurn',
    );
    expect(roundBeat(before, live({ hole: 2, live: 'a' }), 'b', motion, false)?.haptic).toBe(
      'newHole',
    );
  });

  it('stays quiet for strokes and the round ending', () => {
    const before = live();
    expect(roundBeat(before, live(), 'b', motion, false)).toBeNull();
    expect(roundBeat(before, live({ live: null, onTee: false }), 'a', motion, false)).toBeNull();
  });
});
