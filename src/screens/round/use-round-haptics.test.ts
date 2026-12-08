import { motion } from '@/theme/motion';

import { roundBeat, type HapticFrame } from './use-round-haptics';

const live = (patch: Partial<HapticFrame> = {}): HapticFrame => ({
  phase: 'live',
  hole: 1,
  live: 'b',
  activeRow: 1,
  ...patch,
});

describe('roundBeat', () => {
  it('taps as the first ball lands on the tee, harder if it is yours', () => {
    const wait: HapticFrame = { phase: 'wait', hole: 1, live: null, activeRow: null };
    const landing = live({ phase: 'landing', live: 'a', activeRow: 0 });
    const delay = motion.start.roll + motion.dial.travel;
    expect(roundBeat(wait, landing, 'b', motion, false)).toEqual({ haptic: 'landing', delay });
    expect(roundBeat(wait, landing, 'a', motion, false)).toEqual({ haptic: 'yourTurn', delay });
    expect(roundBeat(wait, landing, null, motion, true)).toEqual({ haptic: 'landing', delay: 0 });
  });

  it("taps softly as anyone else's ball rolls into the spot", () => {
    const before = live({ live: 'a', activeRow: 0 });
    expect(roundBeat(before, live({ live: 'c', activeRow: 2 }), 'b', motion, false)).toEqual({
      haptic: 'turn',
      delay: motion.dial.travel,
    });
    expect(roundBeat(before, live({ live: 'c', activeRow: 2 }), null, motion, true)).toEqual({
      haptic: 'turn',
      delay: 0,
    });
  });

  it("taps as the highlight lands on this phone's player", () => {
    const before = live({ live: 'a', activeRow: 0 });
    expect(roundBeat(before, live(), 'b', motion, false)).toEqual({
      haptic: 'yourTurn',
      delay: motion.highlight.base,
    });
    expect(roundBeat(before, live(), 'b', motion, true)).toEqual({ haptic: 'yourTurn', delay: 0 });
  });

  it('ticks as the nav number rolls to a new hole; your turn wins if you go first', () => {
    const before = live({ live: 'c', activeRow: 2 });
    const next = live({ hole: 2, live: 'a', activeRow: 0 });
    expect(roundBeat(before, next, 'b', motion, false)).toEqual({
      haptic: 'newHole',
      delay: motion.navRing.number,
    });
    expect(roundBeat(before, next, 'a', motion, false)?.haptic).toBe('yourTurn');
  });

  it('stays quiet for strokes and the round ending', () => {
    const before = live();
    expect(roundBeat(before, live(), 'b', motion, false)).toBeNull();
    expect(roundBeat(before, live({ live: null, activeRow: null }), 'a', motion, false)).toBeNull();
  });
});
