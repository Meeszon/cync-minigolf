import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameState } from '@/domain';
import type { motion as motionTokens } from '@/theme/motion';

/**
 * - wait: before the round, every ball out of sight under the screen.
 * - landing: the round has started; the first ball rolls onto the tee.
 * - live: the round is on.
 */
export type RoundPhaseName = 'wait' | 'landing' | 'live';

interface RoundPhase {
  phase: RoundPhaseName;
  /** The tee ring flashes: the ball is rolling onto it. */
  flash: boolean;
  sheetOpen: boolean;
  openSheet: () => void;
  closeSheet: () => void;
  /** The (i) in the tee circle: once the sheet has been put away, while the round waits. */
  infoShown: boolean;
}

/**
 * Round not started → In round (the walkthrough's wait / pre / land / live, and the instruction
 * sheet I2): the sheet comes up 420 ms after the screen comes in while the round has not started.
 * When the round starts with the sheet up, the sheet goes down first and everything else waits
 * 280 ms (the walkthrough's `tee`, then `teeGo`): only then does the screen change. The ball
 * starts rolling onto the tee 40 ms into the landing, as the ring starts its flash; 1660 ms after
 * that the tee is gone.
 *
 * A screen that comes in with the round already on (joined late, relaunched) starts live.
 */
export function useRoundPhase(
  status: GameState['status'],
  reduceMotion: boolean,
  motion: typeof motionTokens,
): RoundPhase {
  const [phase, setPhase] = useState<RoundPhaseName>(status === 'notStarted' ? 'wait' : 'live');
  const [starting, setStarting] = useState(false);
  const [flash, setFlash] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDone, setSheetDone] = useState(false);

  // The round starts. With the sheet up it goes down first, and the landing waits for it.
  if (status !== 'notStarted' && phase === 'wait' && !starting) {
    setStarting(true);
    if (sheetOpen && !reduceMotion) setSheetOpen(false);
    else {
      setSheetOpen(false);
      setPhase('landing');
    }
  }
  useEffect(() => {
    if (!starting || phase !== 'wait') return;
    const timer = setTimeout(() => setPhase('landing'), motion.start.afterSheet);
    return () => clearTimeout(timer);
  }, [motion.start.afterSheet, phase, starting]);

  // The landing's steps: the tee ring flashes as the ball rolls on; then the tee is gone.
  useEffect(() => {
    if (phase !== 'landing') return;
    const { start } = motion;
    const timers = [
      setTimeout(() => setFlash(true), reduceMotion ? 0 : start.roll),
      setTimeout(
        () => {
          setPhase('live');
          setFlash(false);
        },
        reduceMotion ? 0 : start.roll + start.settled,
      ),
    ];
    return () => timers.forEach(clearTimeout);
  }, [motion, phase, reduceMotion]);

  // Every time the screen comes in while the round waits, the sheet comes up 420 ms later; but not
  // when it comes back from a page over it (Your group during the round) after the sheet was put
  // away: the (i) is there for that.
  const waiting = useRef(phase === 'wait' && !starting);
  const seen = useRef(sheetDone);
  useEffect(() => {
    waiting.current = phase === 'wait' && !starting;
  }, [phase, starting]);
  useEffect(() => {
    if (sheetDone) seen.current = true;
  }, [sheetDone]);
  useFocusEffect(
    useCallback(() => {
      if (!waiting.current || seen.current) return;
      const timer = setTimeout(() => {
        if (!waiting.current) return;
        setSheetDone(false);
        setSheetOpen(true);
      }, motion.instructionAuto);
      return () => clearTimeout(timer);
    }, [motion.instructionAuto]),
  );

  const openSheet = useCallback(() => {
    if (waiting.current) setSheetOpen(true);
  }, []);
  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    setSheetDone(true);
  }, []);

  return {
    phase,
    flash,
    sheetOpen,
    openSheet,
    closeSheet,
    infoShown: phase === 'wait' && !starting && sheetDone && !sheetOpen,
  };
}
