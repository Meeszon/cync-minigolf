import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { FlatBall, useBallArt } from '@/components/ball';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { GlideView, haptics } from '@/components/motion';
import { BottomNav, useBottomNavSpace } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { TitleBlock } from '@/components/screen/title-block';
import { VenueBadge } from '@/components/venue-badge';
import type { GameState, Round } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { RETURN_BALLS } from './return-balls-layout';
import { returnBallsView } from './return-balls-view';

export interface ReturnBallsScreenProps {
  game: GameState;
  round: Round;
  /** The desk has the balls back: the round is over for this phone. */
  onReturned: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  /** Order is over this screen: the desk closing the round waits until it is gone. */
  covered?: boolean;
}

/** Home after Results while the group's balls are still out; no button, the desk ends it. */
export function ReturnBallsScreen({
  game,
  round,
  onReturned,
  onOrder,
  onStats,
  covered = false,
}: ReturnBallsScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const art = useBallArt();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const view = useMemo(() => returnBallsView(game, round), [game, round]);
  const help = useHelpSheet();

  // Only the desk closing it while this screen shows is the moment; a round already over is not.
  const openAtStart = useRef(!game.ballsReturned);
  useEffect(() => {
    if (!game.ballsReturned) return;
    if (covered) {
      openAtStart.current = false;
      return;
    }
    if (openAtStart.current) haptics.success();
    onReturned();
  }, [covered, game.ballsReturned, onReturned]);

  return (
    <Screen testID="return-balls-screen">
      <ScreenHeader
        left={<VenueBadge />}
        title={copy.returnBalls.header}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={help.show} />}
      />
      <GlideView
        pointerEvents="box-none"
        style={[
          styles.content,
          {
            top: headerBottom,
            bottom: navSpace + RETURN_BALLS.aboveNav,
            left: theme.layout.screenInset,
            right: theme.layout.screenInset,
            gap: RETURN_BALLS.ballsToTitle,
          },
        ]}
      >
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={view.ballsLabel}
          style={styles.balls}
        >
          {view.balls.map((b, i) => (
            <View
              key={b.ball}
              style={{ marginLeft: i === 0 ? 0 : -view.overlap, zIndex: view.balls.length - i }}
            >
              <FlatBall art={art} color={b.print} size={view.ballSize} />
            </View>
          ))}
        </View>
        <TitleBlock title={copy.returnBalls.title} titleVariant="titleSmall" line={view.line} />
      </GlideView>
      <BottomNav
        centre={{ kind: 'roundOver', label: view.navLabel }}
        onOrder={onOrder}
        onStats={onStats}
      />
      <HelpSheet copy={copy.help.returnBalls} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
