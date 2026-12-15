import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { backend } from '@/backend';
import type { RoundStore } from '@/round/round-store';
import { hasCourses } from '@/venue/course';
import type { VenueId } from '@/venue/types';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createStatsStore, followRounds, type StatsState } from './stats-store';
import type { FinishedRound } from './types';

const statsStore = createStatsStore(AsyncStorage);
const statsService = backend.statsService({
  courses: (venueId) => {
    const venue = venues[venueId as VenueId];
    return venue && hasCourses(venue) ? (venue.courses ?? []).map((c) => c.id) : [];
  },
});

export function followFinishedRounds(rounds: RoundStore) {
  followRounds(rounds, statsStore, () => useVenueStore.getState().venueId, Date.now);
}

export function useStats<T>(selector: (state: StatsState) => T): T {
  return useStore(statsStore, selector);
}

export interface VenueHistory {
  /** The venue's finished rounds up to `now`; null until they arrive. */
  rounds: FinishedRound[] | null;
  /** The last try got no answer. */
  failed: boolean;
  retry: () => void;
}

export function useVenueHistory(venueId: string, now: number): VenueHistory {
  const [loaded, setLoaded] = useState<{ key: string; rounds: FinishedRound[] | 'failed' } | null>(
    null,
  );
  const [tries, setTries] = useState(0);
  const key = `${venueId}@${now}`;
  useEffect(() => {
    let current = true;
    statsService
      .venueHistory(venueId, now)
      .then((rounds) => current && setLoaded({ key, rounds }))
      .catch(() => current && setLoaded({ key, rounds: 'failed' }));
    return () => {
      current = false;
    };
  }, [key, now, venueId, tries]);
  const retry = useCallback(() => {
    setLoaded(null);
    setTries((n) => n + 1);
  }, []);
  const mine = loaded?.key === key ? loaded.rounds : null;
  return {
    rounds: mine === 'failed' ? null : mine,
    failed: mine === 'failed',
    retry,
  };
}
