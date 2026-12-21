import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { firstPickRoute, resumedRoutes, seatedIn } from '@/navigation/course-flow';
import { joinLink, takeJoinLink, useJoinLink } from '@/navigation/join-link';
import { useVisit } from '@/navigation/new-visit';
import type { Ready } from '@/navigation/route-state';
import { useOpenStats } from '@/navigation/use-open-stats';
import { useOrderCover } from '@/navigation/use-order-cover';
import { useOrder } from '@/order/app-order';
import { roundStore, useRound } from '@/round/app-round';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';
import { courseStore } from '@/venue/app-course';

import type { JoinScreenProps } from './join-screen';

const FRESH_AFTER_MS = 600;

type JoinRoute = { kind: 'loading' } | Ready<JoinScreenProps>;

export function useJoinRoute(): JoinRoute {
  const glide = useGlideScreen();
  const navigation = useNavigation();
  const status = useRound((s) => s.joinStatus);
  const joinedCode = useRound((s) => s.joinCode);
  const link = useJoinLink();
  const linkIsThisRound = status === 'joined' && link === joinedCode;
  const joiningHere = useRef(false);
  const [fresh, setFresh] = useState(0);
  const visit = useVisit();
  const [cameraLive, setCameraLive] = useState(true);
  const freshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const join = useCallback(async (code: string) => {
    joiningHere.current = true;
    const result = await roundStore.getState().join(code);
    if (result !== 'joined') joiningHere.current = false;
    return result;
  }, []);
  const venue = venues[useVenueStore((s) => s.venueId)];
  const pickFirst = firstPickRoute(venue);
  const onJoined = useCallback(() => glide.go(1, () => router.push(pickFirst)), [glide, pickFirst]);
  const couponWaits = useOrder((s) => s.coupons.length > 0);
  const onStats = useOpenStats(glide);
  const order = useOrderCover(glide, onStats);

  useEffect(() => {
    if (linkIsThisRound) takeJoinLink();
  }, [linkIsThisRound]);

  // The pick screens go under the round, so its group button has them to go back to.
  useEffect(() => {
    if (status === 'idle') joiningHere.current = false;
    const pending = joinLink.getState().code;
    const linkedElsewhere = pending !== null && pending !== roundStore.getState().joinCode;
    if (status === 'joined' && !joiningHere.current && !linkedElsewhere && navigation.isFocused()) {
      const { round, game, claimedBall, enteredRound } = roundStore.getState();
      const course = courseStore.getState();
      const done = {
        coursePicked: course.courseId !== null && course.roundId === round?.id,
        ballClaimed: claimedBall !== null,
        ballNamed: seatedIn(game?.players, claimedBall),
        enteredRound,
      };
      for (const route of resumedRoutes(venue, done)) router.push(route);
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

  if (status === 'resuming') return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    key: `${visit}.${fresh}`,
    props: {
      join,
      onJoined,
      onOrder: order.open,
      onStats,
      orderBadge: couponWaits,
      cameraLive: cameraLive && !order.covered,
      linkCode: linkIsThisRound ? null : link,
      onLinkTaken: takeJoinLink,
    },
  };
}
