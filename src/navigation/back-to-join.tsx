import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/** Out of the round: back down the stack to Join a round, or into this screen's place. */
export function BackToJoin() {
  useFocusEffect(
    useCallback(() => {
      router.dismissTo('/');
    }, []),
  );
  return null;
}
