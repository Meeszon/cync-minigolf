import { motion } from '@/theme/motion';

import { gapMode, gapMove, gapStart } from './tee-gap';

describe('gapMode', () => {
  it('follows the tee before the round and on each turn', () => {
    expect(gapMode('wait', 'off', false)).toBe('notStarted');
    expect(gapMode('landing', 'off', false)).toBe('notStarted');
    expect(gapMode('landing', 'off', true)).toBe('firstTee');
    expect(gapMode('live', 'off', false)).toBe('closed');
    expect(gapMode('live', 'waiting', false)).toBe('waiting');
    expect(gapMode('live', 'landing', false)).toBe('landing');
  });
});

describe('gapMove', () => {
  const out = (1 - 0.7) * motion.start.ring;

  it('opens with the waiting tee’s fade in', () => {
    expect(gapMove('closed', 'waiting', false, motion)).toEqual({
      to: 1,
      delay: 380,
      duration: 420,
      curve: 'in',
    });
    expect(gapMove(null, 'waiting', false, motion)?.delay).toBe(380);
  });

  it('closes with the tee’s fade out as a ball lands', () => {
    for (const mode of ['landing', 'firstTee'] as const) {
      const move = gapMove(mode === 'landing' ? 'waiting' : 'notStarted', mode, false, motion);
      expect(move).toEqual({ to: 0, delay: 0.7 * motion.start.ring, duration: out, curve: 'out' });
      expect(move!.delay + move!.duration).toBeCloseTo(motion.start.ring);
    }
  });

  it('leaves the closing alone once the tee has gone', () => {
    expect(gapMove('landing', 'closed', false, motion)).toBeNull();
    expect(gapMove('firstTee', 'closed', false, motion)).toBeNull();
    expect(gapMove('closed', 'closed', false, motion)).toBeNull();
  });

  it('opens again at once when a landing ball leaves the tee', () => {
    expect(gapMove('landing', 'waiting', false, motion)).toMatchObject({ to: 1, delay: 0 });
  });

  it('never snaps shut when the tee goes without a landing', () => {
    expect(gapMove('waiting', 'closed', false, motion)).toEqual({
      to: 0,
      delay: 0,
      duration: out,
      curve: 'out',
    });
  });

  it('matches the tee under Reduce Motion: in at once over 200 ms, out with it', () => {
    expect(gapMove('closed', 'waiting', true, motion)).toEqual({
      to: 1,
      delay: 0,
      duration: 200,
      curve: 'in',
    });
    expect(gapMove('waiting', 'closed', true, motion)).toMatchObject({ to: 0, duration: 0 });
    expect(gapMove('notStarted', 'firstTee', true, motion)).toMatchObject({ to: 0, duration: 0 });
  });

  it('is there from the start before the round', () => {
    expect(gapStart('notStarted')).toBe(1);
    expect(gapMove(null, 'notStarted', false, motion)).toMatchObject({ to: 1, duration: 0 });
    expect(gapStart('waiting')).toBe(0);
    expect(gapStart('closed')).toBe(0);
  });
});
