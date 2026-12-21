import AsyncStorage from '@react-native-async-storage/async-storage';

import { useVenueStore } from '@/venue/venue-store';
import { venueIds } from '@/venue/venues';

const KEY = 'demo.venue';

export function keepLastVenue(): () => void {
  const atLaunch = useVenueStore.getState().venueId;
  AsyncStorage.getItem(KEY).then(
    (saved) => {
      const venue = venueIds.find((id) => id === saved);
      const { venueId, setVenueId } = useVenueStore.getState();
      if (venue && venueId === atLaunch) setVenueId(venue);
    },
    () => undefined,
  );
  return useVenueStore.subscribe(({ venueId }, was) => {
    if (venueId !== was.venueId) void AsyncStorage.setItem(KEY, venueId).catch(() => undefined);
  });
}
