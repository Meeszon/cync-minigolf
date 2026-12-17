import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View, type TextStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { formatNumber } from '@/format';
import { bezier, evenWhenReduced } from '@/components/motion';
import { lineBoxHeight } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import type { FixCard } from './fix-view';
import { railFade } from './hole-rail-frame';

export const RailCard = memo(function RailCard({
  card,
  i,
  x,
  near,
  centred,
  instantColour,
  left,
  still,
  onPress,
}: {
  card: FixCard;
  i: number;
  x: SharedValue<number>;
  near: SharedValue<number>;
  centred: boolean;
  instantColour: SharedValue<boolean>;
  left: number;
  still: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const copy = useCopy();
  const rail = theme.fix.rail;
  const number = useMemo(() => railNumberStyle(theme.text.railNumber), [theme]);
  const { slot } = rail;
  const fills = [theme.colors.stepperFill, theme.colors.primaryFill];
  const inks = [theme.colors.text, theme.colors.ink];
  const reachable = card.reachable;
  const later = theme.colors.placeholder;
  const curve = useMemo(
    () => ({
      ...evenWhenReduced,
      duration: theme.motion.holePicker.colour,
      easing: bezier(theme.motion.cssEaseOut),
    }),
    [theme],
  );

  const lit = useSharedValue(centred ? 1 : 0);
  useAnimatedReaction(
    () => near.get() === i,
    (on, was) => {
      if (was === null || on === was) return;
      lit.set(instantColour.get() ? Number(on) : withTiming(Number(on), curve));
    },
  );

  const frame = useAnimatedStyle(() => {
    const f = railFade(i * slot - x.get(), rail, still);
    return { opacity: f.opacity, transform: [{ scale: f.scale }] };
  });
  const fill = useAnimatedStyle(() =>
    reachable ? { backgroundColor: interpolateColor(lit.get(), [0, 1], fills) } : {},
  );
  const ink = useAnimatedStyle(() =>
    reachable ? { color: interpolateColor(lit.get(), [0, 1], inks) } : {},
  );
  const dot = useAnimatedStyle(() =>
    reachable ? { backgroundColor: interpolateColor(lit.get(), [0, 1], inks) } : {},
  );

  return (
    <View style={[styles.slot, { left, top: rail.pad, width: slot, height: rail.slotHeight }]}>
      <Pressable disabled={!onPress} onPress={onPress} accessible={false}>
        <Animated.View
          style={[
            styles.card,
            {
              width: rail.card,
              height: rail.cardHeight,
              borderRadius: rail.radius,
              gap: rail.gap,
            },
            reachable ? null : { borderWidth: rail.ring, borderColor: theme.colors.cardRing },
            fill,
            frame,
          ]}
        >
          <View style={[styles.centre, { height: rail.numberHeight }]}>
            <Animated.Text
              allowFontScaling={false}
              style={[number, { color: reachable ? theme.colors.text : later }, ink]}
            >
              {formatNumber(card.hole)}
            </Animated.Text>
          </View>
          <View style={[styles.centre, { height: card.now ? rail.tagHeight : 0 }]}>
            {card.now ? (
              <Animated.Text
                allowFontScaling={false}
                style={[
                  theme.text.railTag,
                  styles.tag,
                  { color: theme.colors.text, opacity: rail.tagOpacity },
                  ink,
                ]}
              >
                {copy.round.fix.now}
              </Animated.Text>
            ) : null}
          </View>
          {card.fixed ? (
            <Animated.View
              style={[
                styles.dot,
                {
                  top: rail.dotInset,
                  right: rail.dotInset,
                  width: theme.fix.dot,
                  height: theme.fix.dot,
                  borderRadius: theme.fix.dot / 2,
                  backgroundColor: reachable ? theme.colors.text : later,
                },
                dot,
              ]}
            />
          ) : null}
        </Animated.View>
      </Pressable>
    </View>
  );
});

// No lineHeight or offset: iOS cuts the number to a set line; the font's own box centres it in every font.
function railNumberStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize, fontWeight, transform } = base;
  return {
    fontFamily,
    fontSize,
    fontWeight,
    ...(transform && { transform }),
    height: lineBoxHeight(base),
    letterSpacing: 0,
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  };
}
const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    textAlign: 'center',
  },
  dot: {
    position: 'absolute',
  },
});
