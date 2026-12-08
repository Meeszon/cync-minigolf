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
  const roll = motion.dial.travel;

  it('opens quickly with the waiting tee’s fade in, as the leaving ball clears the spot', () => {
    expect(gapMove('closed', 'waiting', false, motion)).toEqual({
      to: 1,
      delay: 240,
      duration: 240,
      curve: 'in',
    });
    expect(gapMove(null, 'waiting', false, motion)?.delay).toBe(240);
  });

  it('closes under the ball rolling in, timed, and shut exactly as it lands', () => {
    for (const [from, mode] of [
      ['waiting', 'landing'],
      ['notStarted', 'firstTee'],
    ] as const) {
      const move = gapMove(from, mode, false, motion)!;
      expect(move).toEqual({ to: 0, delay: 460, duration: 300, curve: 'out' });
      // Not before the ball is near (past half its roll), never open under the landed ball.
      expect(move.delay).toBeGreaterThan(0.55 * roll);
      expect(move.duration).toBeGreaterThan(0);
      expect(move.delay + move.duration).toBe(roll);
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
      duration: 300,
      curve: 'out',
    });
  });

  it('matches the tee under Reduce Motion: in at once over 200 ms, shut as the ball jumps', () => {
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
