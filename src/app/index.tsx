import { Redirect, router } from 'expo-router';
import { useCallback, useState } from 'react';

import { Screen } from '@/components/screen/screen';
import { DevLink } from '@/dev/dev-link';
import { roundStore, useRound } from '@/round/app-round';
import { JoinScreen } from '@/screens/join/join-screen';

/**
 * The app's entry: Join a round. With a round already joined (resumed after a relaunch, or joined
 * from the dev panel) it goes straight on to the round.
 */
export default function JoinRoute() {
  const status = useRound((s) => s.joinStatus);
  // A join started here plays its own accepted sequence before it moves on.
  const [joiningHere, setJoiningHere] = useState(false);

  const join = useCallback(async (code: string) => {
    setJoiningHere(true);
    const result = await roundStore.getState().join(code);
    if (result !== 'joined') setJoiningHere(false);
    return result;
  }, []);
  const onJoined = useCallback(() => router.replace('/pick-ball'), []);

  if (status === 'resuming') return <Screen>{null}</Screen>;
  if (status === 'joined' && !joiningHere) return <Redirect href="/pick-ball" />;

  return (
    <>
      <JoinScreen join={join} onJoined={onJoined} />
      <DevLink />
    </>
  );
}
