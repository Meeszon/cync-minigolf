import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import type { GlideScreen } from '@/components/motion';

/** Glides on to Join a round; `onGone` runs once this screen has unmounted, so it never shows empty. */
export function useLeaveToJoin(glide: GlideScreen, onGone: () => void) {
  const leaving = useRef(false);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  }, [onGone]);
  useEffect(
    () => () => {
      if (leaving.current) gone.current();
    },
    [],
  );
  return useCallback(
    () =>
      glide.go(1, () => {
        leaving.current = true;
        router.dismissTo('/');
      }),
    [glide],
  );
}
