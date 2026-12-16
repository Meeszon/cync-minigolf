import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

export function BackToJoin() {
  useFocusEffect(
    useCallback(() => {
      router.dismissTo('/');
    }, []),
  );
  return null;
}
