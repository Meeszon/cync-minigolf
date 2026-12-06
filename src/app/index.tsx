import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { BallWarmup } from '@/components/ball';
import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { DevLink } from '@/dev/dev-link';
import { roundStore, useRound } from '@/round/app-round';
import { JoinScreen } from '@/screens/join/join-screen';

/** After the Glide out, Join a round is made fresh under the round's screens this much later. */
const FRESH_AFTER_MS = 600;

/**
 * The app's entry: Join a round. It stays mounted under the round's screens (they are pushed on
 * top), so Back to it is instant. While it is covered it is made fresh (the code boxes empty, the
 * camera paused), ready for the next round. With a round already joined (resumed after a
 * relaunch, or joined from the dev panel) it goes straight on to the round.
 */
export default function JoinRoute() {
  const glide = useGlideScreen();
  const navigation = useNavigation();
  const status = useRound((s) => s.joinStatus);
  // A join started here plays its own accepted sequence before it moves on.
  const joiningHere = useRef(false);
  // Bumped while covered: a new Join screen, as if the app had just opened.
  const [fresh, setFresh] = useState(0);
  // In view and settled: the camera runs only then.
  const [live, setLive] = useState(true);
  const freshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const join = useCallback(async (code: string) => {
    joiningHere.current = true;
    const result = await roundStore.getState().join(code);
    if (result !== 'joined') joiningHere.current = false;
    return result;
  }, []);
  const onJoined = useCallback(() => glide.go(1, () => router.push('/pick-ball')), [glide]);

  // Joined, but not here (a resumed round, or the dev panel): on to the round. A phone that had
  // gone on to the round goes straight back to it, with Your group under it for the group button.
  useEffect(() => {
    if (status === 'idle') joiningHere.current = false;
    if (status === 'joined' && !joiningHere.current && navigation.isFocused()) {
      router.push('/pick-ball');
      if (roundStore.getState().enteredRound) router.push('/round');
    }
  }, [navigation, status]);

  useFocusEffect(
    useCallback(() => {
      // Back in view: the camera starts once the content has glided in, so starting it does not
      // hold up the first frames.
      const start = setTimeout(() => setLive(true), FRESH_AFTER_MS);
      // Back before it was made fresh (a very quick Back): do it now.
      if (freshTimer.current) {
        clearTimeout(freshTimer.current);
        freshTimer.current = null;
        joiningHere.current = false;
        setFresh((n) => n + 1);
      }
      return () => {
        clearTimeout(start);
        setLive(false);
        // Covered by the round: made fresh once the Glide out is over.
        if (joiningHere.current) {
          freshTimer.current = setTimeout(() => {
            freshTimer.current = null;
            joiningHere.current = false;
            setFresh((n) => n + 1);
          }, FRESH_AFTER_MS);
        }
      };
    }, []),
  );

  useEffect(
    () => () => {
      if (freshTimer.current) clearTimeout(freshTimer.current);
    },
    [],
  );

  if (status === 'resuming') return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <JoinScreen key={fresh} join={join} onJoined={onJoined} cameraLive={live} />
      {/* The balls of Pick your ball, made ready while the code is scanned. */}
      <BallWarmup />
      <DevLink />
    </GlideProvider>
  );
}
