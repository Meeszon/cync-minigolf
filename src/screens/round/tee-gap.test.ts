import { motion } from '@/theme/motion';

import { TEE_FLASH, flashGone, gapOpen, ringStroke, teeMode, teeMove, teeStart } from './tee-gap';

describe('teeMode', () => {
  it('follows the tee before the round and on each turn', () => {
    expect(teeMode('wait', 'off')).toBe('notStarted');
    expect(teeMode('landing', 'off')).toBe('firstTee');
    expect(teeMode('live', 'off')).toBe('closed');
    expect(teeMode('live', 'waiting')).toBe('waiting');
    expect(teeMode('live', 'landing')).toBe('landing');
  });
});

describe('the flash', () => {
  const stroke = (ring: number, shown = 1) => ringStroke(shown, ring, 0.5, 2.5, 4);

  it('holds, peaks white and wide, then fades out', () => {
    expect(stroke(0)).toEqual({ strokeOpacity: 0.5, strokeWidth: 2.5 });
    expect(stroke(TEE_FLASH.hold)).toEqual({ strokeOpacity: 0.5, strokeWidth: 2.5 });
    expect(stroke(TEE_FLASH.peak).strokeOpacity).toBeCloseTo(1);
    expect(stroke(TEE_FLASH.peak).strokeWidth).toBeCloseTo(4);
    expect(stroke(1).strokeOpacity).toBeCloseTo(0);
  });

  it('is scaled by the tee’s fade', () => {
    expect(stroke(0, 0.5).strokeOpacity).toBeCloseTo(0.25);
    expect(stroke(0, 0).strokeOpacity).toBe(0);
  });

  it('shuts the gap exactly as the ring fades, never before the peak', () => {
    for (const ring of [0, 0.3, TEE_FLASH.hold, TEE_FLASH.peak]) expect(gapOpen(1, ring)).toBe(1);
    for (const ring of [0.75, 0.85, 0.95, 1]) {
      expect(gapOpen(1, ring)).toBeCloseTo(stroke(ring).strokeOpacity);
    }
    expect(gapOpen(1, 1)).toBeCloseTo(0);
    expect(flashGone(1)).toBeCloseTo(1);
  });

  it('opens the gap with the tee’s fade', () => {
    expect(gapOpen(0, 0)).toBe(0);
    expect(gapOpen(0.4, 0)).toBeCloseTo(0.4);
  });
});

describe('teeMove', () => {
  const { turnLabel, start, tee, reducedFade } = motion;

  it('comes in with who’s up, as the ball that played clears the spot', () => {
    for (const from of ['closed', null] as const) {
      expect(teeMove(from, 'waiting', false, motion, 0)).toEqual({
        shown: { from: 0, to: 1, delay: turnLabel.delay, duration: turnLabel.duration },
        ring: { to: 0, delay: 0, duration: 0 },
      });
    }
  });

  it('never pops in after a finished flash (the flash leaves `shown` at 1, nothing visible)', () => {
    const now = gapOpen(1, 1);
    const move = teeMove('closed', 'waiting', false, motion, now)!;
    expect(move.shown?.from).toBeCloseTo(0);
    expect(move.ring).toEqual({ to: 0, delay: 0, duration: 0 });
  });

  it('carries on from a fade out cut short', () => {
    expect(teeMove('closed', 'waiting', false, motion, 0.6)?.shown?.from).toBe(0.6);
  });

  it('flashes as a ball lands, the fade in left to finish if a ball came early', () => {
    expect(teeMove('waiting', 'landing', false, motion, 1)).toEqual({
      shown: null,
      ring: { from: 0, to: 1, delay: 0, duration: start.ring },
    });
    // The round's first ball sets off a little late, the flash with it.
    expect(teeMove('notStarted', 'firstTee', false, motion, 1)).toEqual({
      shown: null,
      ring: { from: 0, to: 1, delay: start.roll, duration: start.ring },
    });
  });

  it('is gone with the flash, so nothing more to do', () => {
    expect(teeMove('landing', 'closed', false, motion, 0)).toBeNull();
    expect(teeMove('firstTee', 'closed', false, motion, 0)).toBeNull();
    expect(teeMove('closed', 'closed', false, motion, 0)).toBeNull();
  });

  it('comes back from where a flash left it when the landed ball leaves', () => {
    expect(teeMove('landing', 'waiting', false, motion, 0.3)).toEqual({
      shown: { from: 0.3, to: 1, delay: turnLabel.delay, duration: turnLabel.duration },
      ring: { to: 0, delay: 0, duration: 0 },
    });
  });

  it('fades out when it goes without a ball landing', () => {
    expect(teeMove('waiting', 'closed', false, motion, 1)).toEqual({
      shown: { to: 0, delay: 0, duration: tee.out },
      ring: null,
    });
  });

  it('only fades under Reduce Motion: in at once, out as the ball jumps in, no flash', () => {
    expect(teeMove('closed', 'waiting', true, motion, 0)?.shown).toEqual({
      from: 0,
      to: 1,
      delay: 0,
      duration: reducedFade,
    });
    expect(teeMove('waiting', 'closed', true, motion, 1)?.shown).toEqual({
      to: 0,
      delay: 0,
      duration: reducedFade,
    });
    expect(teeMove('notStarted', 'firstTee', true, motion, 1)).toEqual({
      shown: { to: 0, delay: 0, duration: reducedFade },
      ring: null,
    });
  });

  it('is there from the start before the round, and nowhere once it is on', () => {
    expect(teeStart('notStarted')).toBe(1);
    expect(teeMove(null, 'notStarted', false, motion, 0)?.shown).toMatchObject({
      to: 1,
      duration: 0,
    });
    expect(teeStart('waiting')).toBe(0);
    expect(teeStart('closed')).toBe(0);
    expect(teeMove(null, 'closed', false, motion, 0)?.shown).toMatchObject({ to: 0, duration: 0 });
  });

  it('lands the tee on the same beat as the name', () => {
    // The ball that played clears the tee ring about 250 ms into its roll.
    expect(turnLabel.delay).toBeLessThanOrEqual(260);
    expect(turnLabel.delay).toBeGreaterThanOrEqual(200);
  });
});
