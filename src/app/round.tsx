import { useCallback } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { roundKey } from '@/screens/round/round-key';
import { RoundScreen } from '@/screens/round/round-screen';
import { useRoundCover } from '@/screens/round/use-round-cover';
import { useRoundExit } from '@/screens/round/use-round-exit';

/**
 * Round not started and In round: one screen (docs/screens/in-round.md). It comes after Your
 * group (Join the round), or straight from a relaunch. When the round ends it goes on to Results.
 */
export default function RoundRoute() {
  const glide = useGlideScreen();
  const { focused, covered, openGroup } = useRoundCover(glide);
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const { onFixingChange, onMomentChange } = useRoundExit({
    ended: game?.status === 'ended',
    focused,
    glide,
  });
  const onFix = useCallback(
    (fix: { hole: number; ball: string; strokes: number }) =>
      roundStore.getState().fixScore(fix.hole, fix.ball, fix.strokes),
    [],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <RoundScreen
        key={roundKey(round)}
        game={game}
        round={round}
        onGroup={openGroup}
        strokeCap={strokeCap}
        onFix={onFix}
        onFixingChange={onFixingChange}
        onMomentChange={onMomentChange}
        covered={covered}
      />
    </GlideProvider>
  );
}
