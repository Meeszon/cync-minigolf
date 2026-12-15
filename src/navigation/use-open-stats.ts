import { router } from 'expo-router';
import { useCallback } from 'react';

import type { GlideScreen } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

/** Glides on to Stats; none where the venue has no Stats. */
export function useOpenStats(glide: GlideScreen): (() => void) | undefined {
  const statsOn = useTheme().venue.features.stats;
  const openStats = useCallback(() => glide.go(1, () => router.push('/stats')), [glide]);
  return statsOn ? openStats : undefined;
}
