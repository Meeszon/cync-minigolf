import { useEffect, useRef, type RefObject } from 'react';

import type { BallDialHandle } from '@/components/dial/ball-dial';
import type { motion as motionTokens } from '@/theme/motion';

import { emptyDialMemory, planDial, type DialCommand, type DialInput } from './dial-plan';

/** Runs dial-plan.ts's commands on the In round dial as the game goes on. */
export function useRoundDial(
  dial: RefObject<BallDialHandle | null>,
  input: DialInput,
  motion: typeof motionTokens,
): void {
  const memory = useRef(emptyDialMemory());
  // Per seat: a roll or park still waiting. A newer move of the same ball cancels it.
  const waiting = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const { phase, hole, live, onTee, next, balls } = input;
  useEffect(() => {
    const handle = dial.current;
    if (!handle) return;
    const step = planDial(
      memory.current,
      { phase, hole, live, onTee, next, balls },
      { landingRoll: motion.start.roll, park: motion.dial.park },
    );
    memory.current = step.memory;
    for (const command of step.commands) run(handle, command, waiting.current, motion);
  }, [balls, dial, hole, live, motion, next, onTee, phase]);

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
      // One whole turn, now and then two, about a slightly random axis.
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
