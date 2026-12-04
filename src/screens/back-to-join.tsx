import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/**
 * Out of the round (left from the dev panel, or the round is gone): back to Join a round, which
 * stays mounted under the round's screens. Goes back down the stack to it, or puts it in this
 * screen's place if it is not there. Shows nothing; acts when its screen is in focus.
 */
export function BackToJoin() {
  useFocusEffect(
    useCallback(() => {
      router.dismissTo('/');
    }, []),
  );
  return null;
}
