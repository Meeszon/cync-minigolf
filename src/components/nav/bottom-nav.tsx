import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { inactiveTabOpacity } from '@/theme/colors';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';
import { bezier, evenWhenReduced } from '../motion/easing';
import { NumberRing } from './number-ring';

/**
 * The centre of the nav, the round's place in the app:
 * - join: no round yet, a dashed ring with a plus (Join a round).
 * - round: the Number ring with the hole (Round not started, In round, Scores).
 */
export type NavCentre =
  | { kind: 'join' }
  | {
      kind: 'round';
      hole: number;
      holes: number;
      started: boolean;
      /** For VoiceOver, e.g. "Round not started, hole 1 of 18". */
      label: string;
      /** Filled white (Scores is showing). */
      filled?: boolean;
      /** Hole ⇄ Scores. Not a button before the round starts. */
      onPress?: () => void;
    };

interface BottomNavProps {
  centre: NavCentre;
  onOrder?: () => void;
  onStats?: () => void;
  /** Fades the nav away, e.g. while the number pad is up. */
  style?: AnimatedStyle<ViewStyle>;
  /** Not tappable (while it is faded away). */
  inert?: boolean;
  /** The round's coupon waits in Order: a white dot on its icon (Hole in one). */
  orderBadge?: boolean;
}

/**
 * The main nav at the bottom: Order on the left, the round in the centre, Stats on the right.
 * Order and Stats show only when the venue has them.
 */
export function BottomNav({
  centre,
  onOrder,
  onStats,
  style,
  inert = false,
  orderBadge = false,
}: BottomNavProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { features } = theme.venue;
  // The round's nav (Scr_ns) is a little smaller than Join's, its side tabs brighter.
  const inRound = centre.kind === 'round';
  const tab = inRound ? theme.round.navTab : theme.layout.navTabSize;
  const tabOpacity = inRound ? theme.roundFade.tab : inactiveTabOpacity;
  const centreColumn = inRound ? { width: theme.round.navCentreColumn, flex: 0 } : null;

  return (
    <Animated.View
      accessibilityRole="tablist"
      accessibilityLabel="Main"
      pointerEvents={inert ? 'none' : 'auto'}
      style={[
        styles.nav,
        {
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          // Join: 30 from the artboard's bottom, whose home indicator area is 34. The round: 34.
          bottom: inRound ? insets.bottom : Math.max(insets.bottom - 4, theme.spacing.md),
          height: inRound ? theme.round.navHeight : theme.layout.navHeight,
        },
        style,
      ]}
    >
      <View style={styles.cell}>
        {features.order ? (
          <PressableScale
            press="round"
            accessibilityRole="tab"
            accessibilityLabel={
              orderBadge ? 'Order food and drinks, free coupon waiting' : 'Order food and drinks'
            }
            onPress={onOrder}
            style={[styles.tab, { width: tab, height: tab, opacity: tabOpacity }]}
          >
            <Icon name="order" size={24} color={theme.colors.text} />
            <OrderBadge shown={orderBadge} />
          </PressableScale>
        ) : null}
      </View>
      <View style={[styles.cell, centreColumn]}>
        {centre.kind === 'join' ? <JoinRing /> : <RoundRing {...centre} />}
      </View>
      <View style={styles.cell}>
        {features.stats ? (
          <PressableScale
            press="round"
            accessibilityRole="tab"
            accessibilityLabel="Stats"
            onPress={onStats}
            style={[styles.tab, { width: tab, height: tab, opacity: tabOpacity }]}
          >
            <Icon name="stats" size={24} color={theme.colors.text} />
          </PressableScale>
        ) : null}
      </View>
    </Animated.View>
  );
}

/**
 * The coupon's dot on the Order tab: 8 across, 10 in from the tab's top right, popping in (320 ms
 * on the pop curve) as the coupon drops into the tab; under Reduce Motion it fades (200 ms).
 */
function OrderBadge({ shown }: { shown: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    const { easing, holeInOne, reducedFade } = theme.motion;
    progress.set(
      withTiming(shown ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.badge,
        easing: bezier(easing.pop),
      }),
    );
  }, [progress, reduceMotion, shown, theme.motion]);
  const style = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: Math.min(1, Math.max(0, progress.get())) }
      : { transform: [{ scale: Math.max(0, progress.get()) }] },
  );
  const { orderBadge, orderBadgeInset } = theme.round;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.badge,
        {
          top: orderBadgeInset,
          right: orderBadgeInset,
          width: orderBadge,
          height: orderBadge,
          borderRadius: orderBadge,
          backgroundColor: theme.colors.text,
        },
        style,
      ]}
    />
  );
}

/** In a round: the Number ring, the current tab. */
function RoundRing({
  hole,
  holes,
  started,
  filled = false,
  label,
  onPress,
}: Extract<NavCentre, { kind: 'round' }>) {
  const theme = useTheme();
  const size = theme.round.navCentre;
  return (
    <PressableScale
      press={started ? 'round' : 'none'}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: true }}
      disabled={!started || !onPress}
      onPress={onPress}
      style={[styles.tab, { width: size, height: size }]}
    >
      <NumberRing hole={hole} holes={holes} started={started} filled={filled} />
    </PressableScale>
  );
}

/** No round yet: a dashed ring with a plus, the current tab. */
function JoinRing() {
  const theme = useTheme();
  const size = theme.layout.navCentreSize;
  // 16 dashes round a 24 px radius, half dash and half gap.
  const dash = (2 * Math.PI * 24) / 32;
  return (
    <View
      accessible
      accessibilityRole="tab"
      accessibilityLabel="Join a round"
      accessibilityState={{ selected: true }}
      style={[styles.tab, { width: size, height: size }]}
    >
      <Svg width={50} height={50} viewBox="0 0 50 50" fill="none">
        <Circle
          cx={25}
          cy={25}
          r={24}
          stroke={theme.colors.text}
          strokeWidth={2}
          strokeDasharray={[dash, dash]}
          transform="rotate(-90 25 25)"
        />
        <Path
          d="M25 18.583v12.834M18.583 25h12.834"
          stroke={theme.colors.text}
          strokeWidth={1.833}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
  },
  nav: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
