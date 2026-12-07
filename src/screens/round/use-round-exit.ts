import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { motion } from '@/theme/motion';

/**
 * The round is over: Results, 900 ms after the last ball finished (the walkthrough's endT); at
 * once when it was already over as the screen came in (a relaunch). With Fix a score or Your group
 * open, or a hole in one's moment playing, it waits, and goes 900 ms after (a name or fix being
 * made is not lost, and the moment is seen to its end).
 */
export function useRoundExit({
  ended,
  focused,
  glide,
}: {
  ended: boolean;
  focused: boolean;
  glide: GlideScreen;
}) {
  // Fix a score open: Results waits until it is closed (a fix to the last hole is likely then).
  const [fixing, setFixing] = useState(false);
  // A hole in one's moment plays: Results waits for it too (one may end the round).
  const [moment, setMoment] = useState(false);
  const leaving = useRef(false);
  const endedOnArrival = useRef(ended);
  useEffect(() => {
    if (!ended || fixing || moment || !focused || leaving.current) return;
    const timer = setTimeout(
      () => {
        leaving.current = true;
        glide.go(1, () => router.replace('/results'));
      },
      endedOnArrival.current ? 0 : motion.roundEnd,
    );
    return () => clearTimeout(timer);
  }, [ended, fixing, focused, glide, moment]);
  return { onFixingChange: setFixing, onMomentChange: setMoment };
}
