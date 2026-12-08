import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { BallWarmup } from '@/components/ball';
import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { useOrder } from '@/order/app-order';
import { roundStore, useRound } from '@/round/app-round';
import { JoinScreen } from '@/screens/join/join-screen';
import { openJoinedRound } from '@/screens/open-joined-round';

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
  // Opened from a table's code meanwhile, Order is on top and leads to the round itself.
  const onJoined = useCallback(() => {
    if (navigation.isFocused()) glide.go(1, () => router.push('/pick-ball'));
  }, [glide, navigation]);
  const couponWaits = useOrder((s) => s.round?.coupon ?? false);
  const onOrder = useCallback(
    () =>
      glide.go(-1, () => {
        setCameraLive(false);
        router.push('/order');
      }),
    [glide],
  );

  // Joined elsewhere (a resumed round, the dev panel): Pick your ball is pushed under the round
  // so the round's group button has it to go back to.
  useEffect(() => {
    if (status === 'idle') joiningHere.current = false;
    if (status === 'joined' && !joiningHere.current && navigation.isFocused()) {
      openJoinedRound(router.push);
    }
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

  if (status === 'resuming') return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <JoinScreen
        key={fresh}
        join={join}
        onJoined={onJoined}
        onOrder={onOrder}
        orderBadge={couponWaits}
        cameraLive={cameraLive}
      />
      <BallWarmup />
    </GlideProvider>
  );
}
