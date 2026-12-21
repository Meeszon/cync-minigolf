import { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { Ground } from '@/components/ground';
import { ScoreGrid } from '@/components/scores/score-grid';
import { scoreGridMetrics, scoresLayout } from '@/components/scores/score-grid-layout';
import { scoresView } from '@/components/scores/scores-view';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { useScreenSize } from '@/components/screen/use-screen-size';
import type { GameState, Round } from '@/domain';

import { RESULTS } from '../results-layout';

export function ScorecardCover({
  game,
  round,
  progress,
  onClose,
}: {
  game: GameState;
  round: Round;
  progress: SharedValue<number>;
  onClose: () => void;
}) {
  const copy = useCopy();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { roomY } = useScreenSize();
  const headerBottom = useHeaderBottom();
  const scores = useMemo(() => scoresView(game, round, copy.scores), [game, round, copy]);
  const top = headerBottom + scoresLayout.top;
  const metrics = useMemo(
    () =>
      scoreGridMetrics({
        width: width - scoresLayout.inset * 2,
        height: height - insets.bottom - scoresLayout.bottom - top,
        holes: scores.holes,
        players: scores.columns.length,
        extra: roomY,
        layout: scoresLayout,
      }),
    [height, insets.bottom, roomY, scores.columns.length, scores.holes, top, width],
  );
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, (progress.get() * RESULTS.cover.riseIn) / RESULTS.cover.fadeIn),
    transform: [{ translateY: (1 - progress.get()) * RESULTS.cover.from }],
  }));
  return (
    <Animated.View style={[styles.cover, style]} accessibilityViewIsModal>
      <Ground />
      <ScreenHeader
        title={copy.results.scorecard.title}
        left={
          <RoundIconButton icon="dismiss" label={copy.results.scorecard.close} onPress={onClose} />
        }
      />
      <View
        style={{ position: 'absolute', top, left: scoresLayout.inset, right: scoresLayout.inset }}
      >
        <ScoreGrid
          columns={scores.columns}
          rows={scores.rows}
          metrics={metrics}
          accessibilityLabel={scores.accessibilityLabel}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Above the Results header, which is raised over the screen's content.
  cover: {
    ...StyleSheet.absoluteFill,
    zIndex: 4,
  },
});
