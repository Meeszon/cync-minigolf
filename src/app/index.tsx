import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { BallWarmup } from '@/components/ball';
import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { useOrder } from '@/order/app-order';
import { roundStore, useRound } from '@/round/app-round';
import { JoinScreen } from '@/screens/join/join-screen';
import { useOrderCover } from '@/screens/order/use-order-cover';
import { firstPickRoute } from '@/screens/pick-course/course-flow';
import { useTheme } from '@/theme/theme-provider';

const FRESH_AFTER_MS = 600;

/** Join a round; stays mounted under the round's screens and is made fresh while covered. */
export default function JoinRoute() {
  const glide = useGlideScreen();
  const navigation = useNavigation();
  const status = useRound((s) => s.joinStatus);
  const joiningHere = useRef(false);
  const [fresh, setFresh] = useState(0);
  const [cameraLive, setCameraLive] = useState(true);
  const freshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const join = useCallback(async (code: string) => {
    joiningHere.current = true;
    const result = await roundStore.getState().join(code);
    if (result !== 'joined') joiningHere.current = false;
    return result;
  }, []);
  const venue = useTheme().venue;
  const pickFirst = firstPickRoute(venue);
  const onJoined = useCallback(() => glide.go(1, () => router.push(pickFirst)), [glide, pickFirst]);
  const couponWaits = useOrder((s) => s.round?.coupon ?? false);
  const statsOn = venue.features.stats;
  const openStats = useCallback(() => glide.go(1, () => router.push('/stats')), [glide]);
  const order = useOrderCover(glide, statsOn ? openStats : undefined);

  // Joined elsewhere (a resumed round, the dev panel): the pick screens are pushed under the round
  // so the round's group button has them to go back to.
  useEffect(() => {
    if (status === 'idle') joiningHere.current = false;
    if (status === 'joined' && !joiningHere.current && navigation.isFocused()) {
      const entered = roundStore.getState().enteredRound;
      router.push(pickFirst);
      if (entered && pickFirst !== '/pick-ball') router.push('/pick-ball');
      if (entered) router.push('/round');
    }
    // The venue's flow as it stands when the round arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, status]);

  useFocusEffect(
    useCallback(() => {
      // Starting the camera during the glide-in holds up its first frames.
      const start = setTimeout(() => setCameraLive(true), FRESH_AFTER_MS);
      if (freshTimer.current) {
        clearTimeout(freshTimer.current);
        freshTimer.current = null;
        joiningHere.current = false;
        setFresh((n) => n + 1);
      }
      return () => {
        clearTimeout(start);
        setCameraLive(false);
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

  if (status === 'resuming') return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <JoinScreen
        key={fresh}
        join={join}
        onJoined={onJoined}
        onOrder={order.open}
        onStats={statsOn ? openStats : undefined}
        orderBadge={couponWaits}
        cameraLive={cameraLive && !order.covered}
      />
      <BallWarmup />
    </GlideProvider>
  );
}
