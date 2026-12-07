import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { ResultsScreen } from '@/screens/results/results-screen';

/** Results (docs/screens/results.md). */
export default function ResultsRoute() {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const you = useRound((s) => s.claimedBall);
  const field = useRound((s) => s.scoreField);

  useEffect(() => {
    void roundStore.getState().loadScoreField();
  }, [round]);

  // OPEN: Results' Home (should go on to Return balls; for now it leaves the round).
  const leaving = useRef(false);
  const onHome = useCallback(
    () =>
      glide.go(-1, () => {
        leaving.current = true;
        router.dismissTo('/');
      }),
    [glide],
  );
  // Left once this screen has gone, so it never shows empty.
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <ResultsScreen game={game} round={round} you={you} field={field} onHome={onHome} />
    </GlideProvider>
  );
}
