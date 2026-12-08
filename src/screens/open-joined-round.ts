import { router, type Href } from 'expo-router';

import { roundStore } from '@/round/app-round';

/** On to a round joined elsewhere, with Pick your ball under it for the round's group button. */
export function openJoinedRound(openFirst: (page: Href) => void) {
  openFirst('/pick-ball');
  if (roundStore.getState().enteredRound) router.push('/round');
}
