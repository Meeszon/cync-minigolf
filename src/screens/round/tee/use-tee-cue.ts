import { useEffect, useState } from 'react';

import type { motion as motionTokens } from '@/theme/motion';

import type { RoundPhaseName } from '../use-round-phase';

export type TeeCue = 'off' | 'waiting' | 'landing';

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
