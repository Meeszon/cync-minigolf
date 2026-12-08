import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { motion } from '@/theme/motion';

/**
 * Goes to Results once the round is over; it waits while Fix a score, Your group or Order is open or a
 * moment plays, so a fix or name being made is not lost and the moment is seen to its end.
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
  const [fixing, setFixing] = useState(false);
  // One may end the round.
  const [moment, setMoment] = useState(false);
  const leaving = useRef(false);
  const endedOnArrival = useRef(ended);
  useEffect(() => {
    if (!ended || fixing || moment || !focused || leaving.current) return;
    const timer = setTimeout(
      () => {
        // Not taken while a page is being opened: it goes once that page has closed.
        glide.go(1, () => {
          leaving.current = true;
          router.replace('/results');
        });
      },
      endedOnArrival.current ? 0 : motion.roundEnd,
    );
    return () => clearTimeout(timer);
  }, [ended, fixing, focused, glide, moment]);
  return { onFixingChange: setFixing, onMomentChange: setMoment };
}
