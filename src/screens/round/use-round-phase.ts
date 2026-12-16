import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameState } from '@/domain';
import type { motion as motionTokens } from '@/theme/motion';

export type RoundPhaseName = 'wait' | 'landing' | 'live';

interface RoundPhase {
  phase: RoundPhaseName;
  sheetOpen: boolean;
  openSheet: () => void;
  closeSheet: () => void;
}

export function useRoundPhase(
  status: GameState['status'],
  reduceMotion: boolean,
  motion: typeof motionTokens,
): RoundPhase {
  const [phase, setPhase] = useState<RoundPhaseName>(status === 'notStarted' ? 'wait' : 'live');
  const [starting, setStarting] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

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
    const timer = setTimeout(() => setPhase('live'), reduceMotion ? 0 : start.roll + start.settled);
    return () => clearTimeout(timer);
  }, [motion, phase, reduceMotion]);

  const waiting = useRef(phase === 'wait' && !starting);
  const seen = useRef(false);
  useEffect(() => {
    waiting.current = phase === 'wait' && !starting;
  }, [phase, starting]);
  useFocusEffect(
    useCallback(() => {
      if (!waiting.current || seen.current) return;
      const timer = setTimeout(() => {
        if (waiting.current) setSheetOpen(true);
      }, motion.instructionAuto);
      return () => clearTimeout(timer);
    }, [motion.instructionAuto]),
  );

  const openSheet = useCallback(() => {
    if (waiting.current) setSheetOpen(true);
  }, []);
  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    seen.current = true;
  }, []);

  return { phase, sheetOpen, openSheet, closeSheet };
}
