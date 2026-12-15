import { useEffect, useState } from 'react';

import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from '../use-round-phase';

/** waiting: the empty live spot shows the tee; landing: the ball rolls onto it and it flashes. */
export type TeeCue = 'off' | 'waiting' | 'landing';

/** The tee circle on each turn, as on the round's first: there while the up ball is awaited. */
export function useTeeCue(
  phase: RoundPhaseName,
  live: string | null,
  onTee: boolean,
  reduceMotion: boolean,
  motion: typeof motionTokens,
): TeeCue {
  const waiting = phase === 'live' && live !== null && !onTee;
  const [cue, setCue] = useState<TeeCue>(waiting ? 'waiting' : 'off');
  if (waiting && cue !== 'waiting') setCue('waiting');
  else if (!waiting && cue === 'waiting') {
    setCue(onTee && live !== null && !reduceMotion ? 'landing' : 'off');
  }

  useEffect(() => {
    if (cue !== 'landing') return;
    const timer = setTimeout(() => setCue('off'), motion.start.settled);
    return () => clearTimeout(timer);
  }, [cue, motion.start.settled]);

  return cue;
}
