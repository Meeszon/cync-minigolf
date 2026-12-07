import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { motion } from '@/theme/motion';

/**
 * Goes to Results once the round is over; it waits while Fix a score or Your group is open or a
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
        leaving.current = true;
        glide.go(1, () => router.replace('/results'));
      },
      endedOnArrival.current ? 0 : motion.roundEnd,
    );
    return () => clearTimeout(timer);
  }, [ended, fixing, focused, glide, moment]);
  return { onFixingChange: setFixing, onMomentChange: setMoment };
}
