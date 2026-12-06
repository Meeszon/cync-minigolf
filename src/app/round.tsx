import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { DevLink } from '@/dev/dev-link';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { RoundScreen } from '@/screens/round/round-screen';
import { motion } from '@/theme/tokens';
import type { Round } from '@/domain';

/** A number per round joined, so a new round (the dev panel) gets a fresh screen. */
const roundKeys = new WeakMap<Round, number>();
let lastKey = 0;
function keyOf(round: Round): number {
  let key = roundKeys.get(round);
  if (key === undefined) {
    key = ++lastKey;
    roundKeys.set(round, key);
  }
  return key;
}

/**
 * Round not started and In round: one screen (docs/screens/in-round.md). It comes after Your
 * group (Join the round), or straight from a relaunch. When the round ends it goes on to Results.
 */
export default function RoundRoute() {
  const glide = useGlideScreen();
  // Your group during the round is a page pushed over this screen: the round goes on underneath.
  const focused = useIsFocused();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const ended = game?.status === 'ended';
  // Fix a score open: Results waits until it is closed (a fix to the last hole is likely then).
  const [fixing, setFixing] = useState(false);
  const onFix = useCallback(
    (fix: { hole: number; ball: string; strokes: number }) =>
      roundStore.getState().fixScore(fix.hole, fix.ball, fix.strokes),
    [],
  );

  // Your group during the round (docs/screens/group-in-round.md): a page over the round, pushed
  // with the Glide; its × and Back to the round glide back here.
  const onGroup = useCallback(() => glide.go(1, () => router.push('/group')), [glide]);

  // The round is over: Results, 900 ms after the last ball finished (the walkthrough's endT); at
  // once when it was already over as the screen came in (a relaunch). With Fix a score or Your group
  // open it waits, and goes 900 ms after it closes (a name or fix being made is not lost).
  const leaving = useRef(false);
  const endedOnArrival = useRef(ended);
  useEffect(() => {
    if (!ended || fixing || !focused || leaving.current) return;
    const timer = setTimeout(
      () => {
        leaving.current = true;
        glide.go(1, () => router.replace('/results'));
      },
      endedOnArrival.current ? 0 : motion.roundEnd,
    );
    return () => clearTimeout(timer);
  }, [ended, fixing, focused, glide]);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <RoundScreen
        key={keyOf(round)}
        game={game}
        round={round}
        onGroup={onGroup}
        strokeCap={strokeCap}
        onFix={onFix}
        onFixingChange={setFixing}
        covered={!focused}
      />
      <DevLink />
    </GlideProvider>
  );
}
