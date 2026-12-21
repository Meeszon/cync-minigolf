import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import type { SendResult } from '@/round';
import { roundStore, useRound } from '@/round/app-round';
import { useVenue } from '@/theme/theme-provider';

import { inNextRoundSetup, nextRoundRoute, seatedIn } from './course-flow';

export function useNextRound<T>(glide: GlideScreen, shown: T) {
  const route = nextRoundRoute(useVenue());
  const inHand = useRound((s) =>
    inNextRoundSetup(seatedIn(s.game?.players, s.claimedBall), s.enteredRound),
  );
  const [held, setHeld] = useState<{ shown: T } | null>(null);
  const latest = useRef(shown);
  const moving = useRef(false);
  useEffect(() => {
    latest.current = shown;
  }, [shown]);

  // The store moves to the next round before the glide, so the old page keeps what it showed.
  const playNext = useCallback(async (): Promise<SendResult> => {
    if (moving.current) return { ok: true };
    moving.current = true;
    if (!inHand) {
      setHeld({ shown: latest.current });
      const result = await roundStore.getState().playNextRound();
      if (!result.ok) {
        moving.current = false;
        setHeld(null);
        return result;
      }
    }
    if (route === '/round') await roundStore.getState().setEnteredRound(true);
    glide.go(1, () => {
      router.dismissTo('/');
      router.push(route);
    });
    return { ok: true };
  }, [glide, inHand, route]);

  return { shown: held ? held.shown : shown, playNext };
}
