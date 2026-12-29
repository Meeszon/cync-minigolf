import { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { FlatBall, useBallArt } from '@/components/ball';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { GlideView, haptics } from '@/components/motion';
import { BottomNav, useBottomNavSpace } from '@/components/nav/bottom-nav';
import { NavSwipe } from '@/components/nav/nav-swipe';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { TitleBlock } from '@/components/screen/title-block';
import { Toast, useToast } from '@/components/toast';
import { VenueBadge } from '@/components/venue-badge';
import type { GameState, Round } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { RETURN_BALLS } from './return-balls-layout';
import { returnBallsView } from './return-balls-view';

export interface ReturnBallsScreenProps {
  game: GameState;
  round: Round;
  onReturned: () => void;
  onPlayAnother?: () => Promise<SendResult>;
  onOrder?: () => void;
  onStats?: () => void;
  covered?: boolean;
}

export function ReturnBallsScreen({
  game,
  round,
  onReturned,
  onPlayAnother,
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
  const toast = useToast();
  const playAnother = useCallback(async () => {
    const result = await onPlayAnother?.();
    if (result?.ok === false && result.reason === 'unreachable') {
      toast.show(copy.error.unreachable);
    }
  }, [copy.error.unreachable, onPlayAnother, toast]);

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
      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <NavSwipe onOrder={onOrder} onStats={onStats} enabled={!covered}>
          <View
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
            <TitleBlock title={view.title} titleVariant="titleSmall" line={view.line} />
            {view.playAnother ? (
              <PrimaryButton
                label={copy.returnBalls.dayPass.playAnother}
                onPress={() => void playAnother()}
                style={styles.button}
              />
            ) : null}
          </View>
        </NavSwipe>
      </GlideView>
      <BottomNav
        centre={{ kind: 'roundOver', label: view.navLabel }}
        onOrder={onOrder}
        onStats={onStats}
      />
      <Toast message={toast.message} bottom={navSpace + RETURN_BALLS.aboveNav} />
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
  button: {
    alignSelf: 'stretch',
  },
});
