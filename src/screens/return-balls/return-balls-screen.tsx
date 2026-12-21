/* eslint-disable no-restricted-syntax */
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import {
  NextRoundPreview,
  NextRoundSwitcher,
  useNextRoundPrototype,
} from '@/components/prototype-next-round/next-round-prototype';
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
  onReturned: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  covered?: boolean;
}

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
  const proto = useNextRoundPrototype();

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
        <TitleBlock
          title={proto.variant === 'B' ? 'Done for today?' : copy.returnBalls.title}
          titleVariant="titleSmall"
          line={
            proto.variant === 'B'
              ? 'Your day pass covers more rounds. When you’re done, bring every ball back to the front desk.'
              : view.line
          }
        />
        {proto.variant === 'B' ? (
          <View style={{ alignSelf: 'stretch' }}>
            <PrimaryButton
              label="Play another round"
              onPress={() => proto.playAnother('Return balls')}
            />
          </View>
        ) : null}
      </GlideView>
      <BottomNav
        centre={{ kind: 'roundOver', label: view.navLabel }}
        onOrder={onOrder}
        onStats={onStats}
      />
      <HelpSheet copy={copy.help.returnBalls} open={help.open} onClose={help.hide} />
      <NextRoundPreview game={game} round={round} />
      <NextRoundSwitcher />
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
