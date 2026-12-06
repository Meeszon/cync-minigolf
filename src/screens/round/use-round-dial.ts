import { useEffect, useRef, type RefObject } from 'react';

import type { BallDialHandle } from '@/components/dial/ball-dial';
import type { motion as motionTokens } from '@/theme/tokens';

import { emptyDialMemory, planDial, type DialCommand, type DialInput } from './dial-plan';

/**
 * Drives the In round dial from the game state (dial-plan.ts says what to do; this does it): the
 * balls placed, rolled one place round when the turn passes (the first one onto the tee when the
 * round starts), the live ball tumbling on a putt, and the prints each ball is to show next.
 */
export function useRoundDial(
  dial: RefObject<BallDialHandle | null>,
  input: DialInput,
  motion: typeof motionTokens,
): void {
  const memory = useRef(emptyDialMemory());
  /** Per seat: a roll or park still waiting. A newer move of the same ball cancels it. */
  const waiting = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const { phase, hole, live, next, balls } = input;
  useEffect(() => {
    const handle = dial.current;
    if (!handle) return;
    const step = planDial(
      memory.current,
      { phase, hole, live, next, balls },
      { landingRoll: motion.start.roll, park: motion.dial.park },
    );
    memory.current = step.memory;
    for (const command of step.commands) run(handle, command, waiting.current, motion);
  }, [balls, dial, hole, live, motion, next, phase]);

  useEffect(() => {
    const timers = waiting.current;
    return () => timers.forEach(clearTimeout);
  }, []);
}

function run(
  handle: BallDialHandle,
  command: DialCommand,
  waiting: Map<number, ReturnType<typeof setTimeout>>,
  motion: typeof motionTokens,
) {
  const later = (seat: number, ms: number, fn: () => void) => {
    const timer = setTimeout(() => {
      waiting.delete(seat);
      fn();
    }, ms);
    waiting.set(seat, timer);
  };
  const cancel = (seat: number) => {
    const timer = waiting.get(seat);
    if (timer) clearTimeout(timer);
    waiting.delete(seat);
  };

  switch (command.kind) {
    case 'place':
      cancel(command.seat);
      handle.place(command.seat, command.spot, command.glyph);
      return;
    case 'roll': {
      cancel(command.seat);
      const go = () => handle.roll(command.seat, command.to, command.fromRest, motion.dial.travel);
      if (command.delay > 0) later(command.seat, command.delay, go);
      else go();
      return;
    }
    case 'park':
      later(command.seat, command.after, () => handle.place(command.seat, command.spot));
      return;
    case 'spin': {
      // A putt: one whole turn, now and then two, about a slightly random axis (hitPlan).
      const turns = Math.random() < motion.putt.twoTurnChance ? 2 : 1;
      const duration = turns === 2 ? motion.putt.twoTurns : motion.putt.oneTurn;
      const heading = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5);
      const tilt = (Math.random() - 0.5) * 0.5;
      handle.spin(command.seat, turns, heading, tilt, duration);
      return;
    }
    case 'glyphs':
      handle.glyphs(command.seat, command.queue);
      return;
  }
}
