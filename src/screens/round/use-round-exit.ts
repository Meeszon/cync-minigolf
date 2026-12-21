import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { setToResultsNow, useRoundPage } from '@/navigation/round-page';
import { motion } from '@/theme/motion';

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
  const [moment, setMoment] = useState(false);
  const leaving = useRef(false);
  const endedOnArrival = useRef(ended);
  const now = useRoundPage((s) => s.toResultsNow);
  useEffect(() => () => setToResultsNow(false), []);
  useEffect(() => {
    if (!ended || !focused || leaving.current) return;
    if (!now && (fixing || moment)) return;
    const timer = setTimeout(
      () => {
        glide.go(1, () => {
          leaving.current = true;
          router.replace('/results');
        });
      },
      endedOnArrival.current || now ? 0 : motion.roundEnd,
    );
    return () => clearTimeout(timer);
  }, [ended, fixing, focused, glide, moment, now]);
  return { onFixingChange: setFixing, onMomentChange: setMoment };
}
