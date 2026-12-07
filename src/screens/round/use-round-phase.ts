import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameState } from '@/domain';
import type { motion as motionTokens } from '@/theme/motion';

/** landing: the round has started and the first ball rolls onto the tee. */
export type RoundPhaseName = 'wait' | 'landing' | 'live';

interface RoundPhase {
  phase: RoundPhaseName;
  flash: boolean;
  sheetOpen: boolean;
  openSheet: () => void;
  closeSheet: () => void;
  infoShown: boolean;
}

/** Round not started → In round. Joined late or relaunched, it starts live. */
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

  // With the sheet up, it goes down first and the landing waits for it.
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

  // The sheet comes up each time the screen comes in while the round waits, but not after it was
  // put away: the (i) is there for that.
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
