import type { RefObject } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { formatNumber } from '@/format';
import { BallDot } from '@/components/ball/ball-dot';
import { Crown } from '@/components/crown/crown';
import { crownHeight } from '@/components/crown/crown-shape';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';
import { podiumSaid, type PodiumColumn as PodiumColumnView } from './podium-view';
import { useRise } from './use-rise';

/** One place on the podium: the crown, the face, the name and the block. */
export function PodiumColumn({
  column,
  crownWidth,
  crownRef,
  crownStyle,
  shine,
  block,
  face,
  faceRef,
  blockRef,
  carried,
}: {
  column: PodiumColumnView;
  crownWidth: number;
  crownRef?: RefObject<HostInstance | null>;
  crownStyle: ReturnType<typeof useAnimatedStyle>;
  shine: SharedValue<number>;
  block: SharedValue<number>;
  face: SharedValue<number>;
  faceRef: RefObject<HostInstance | null>;
  blockRef: RefObject<HostInstance | null>;
  carried: SharedValue<boolean>;
}) {
  const theme = useTheme();
  const { podium: P } = RESULTS;
  const { player } = column;
  const rise = useRise(face, P.rise);
  const faceStyle = useAnimatedStyle(() => ({
    opacity: carried.get() ? 0 : face.get(),
    transform: [{ translateY: (1 - face.get()) * P.rise }],
  }));
  // A wipe from the bottom: the window slides up while the block inside stays put.
  const wipeWindow = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - block.get()) * column.height }],
  }));
  const wipeContent = useAnimatedStyle(() => ({
    transform: [{ translateY: -(1 - block.get()) * column.height }],
  }));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={podiumSaid(player)}
      style={[styles.column, { width: column.width }]}
    >
      {column.winner ? (
        <Animated.View
          ref={crownRef}
          style={[
            { width: crownWidth, height: crownHeight(crownWidth), marginBottom: P.crownGap },
            crownStyle,
          ]}
        >
          <Crown width={crownWidth} shine={shine} />
        </Animated.View>
      ) : null}
      <Animated.View ref={faceRef} style={faceStyle}>
        <BallDot
          color={player.fill}
          initial={player.initial}
          size={column.face}
          ring
          ringWidth={column.ring}
          glyph="podiumInitial"
          shadow={column.winner ? P.winnerShadow : P.faceShadow}
        />
      </Animated.View>
      <Animated.View style={[styles.words, rise]}>
        <ThemedText
          variant="listName"
          numberOfLines={1}
          style={[styles.centre, { marginTop: P.nameTop }]}
        >
          {player.name}
        </ThemedText>
        <ThemedText
          variant="status"
          style={[styles.centre, styles.tabular, { marginTop: P.scoreTop }]}
        >
          {formatNumber(player.total)}
        </ThemedText>
      </Animated.View>
      <View
        ref={blockRef}
        style={[styles.blockClip, { marginTop: P.blockTop, height: column.height }]}
      >
        <Animated.View style={[styles.wipe, wipeWindow]}>
          <Animated.View
            style={[
              styles.block,
              wipeContent,
              {
                height: column.height,
                paddingTop: column.pad,
                borderTopLeftRadius: P.blockRadius,
                borderTopRightRadius: P.blockRadius,
                backgroundColor: column.winner ? theme.colors.highlight : theme.colors.listBox,
              },
            ]}
          >
            <ThemedText variant={column.number === 48 ? 'podiumFirst' : 'podiumPlace'}>
              {formatNumber(player.place)}
            </ThemedText>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    textAlign: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  column: {
    flexShrink: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  words: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  blockClip: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  wipe: {
    flex: 1,
    overflow: 'hidden',
  },
  block: {
    alignItems: 'center',
  },
});
