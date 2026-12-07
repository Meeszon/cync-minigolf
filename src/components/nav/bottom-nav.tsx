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

export type NavCentre =
  | { kind: 'join' }
  /** The round is over and this phone has not left it yet. */
  | { kind: 'roundOver'; label: string }
  | {
      kind: 'round';
      hole: number;
      holes: number;
      started: boolean;
      label: string;
      /** Scores is showing. */
      filled?: boolean;
      /** Not a button before the round starts. */
      onPress?: () => void;
    };

interface BottomNavProps {
  centre: NavCentre;
  onOrder?: () => void;
  onStats?: () => void;
  style?: AnimatedStyle<ViewStyle>;
  inert?: boolean;
  /** The round's coupon waits in Order. */
  orderBadge?: boolean;
}

/** Join's and Return balls' nav: how far its top stands above the screen's bottom edge. */
export function useBottomNavSpace(): number {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return navBottom(insets.bottom, theme.spacing.md) + theme.layout.navHeight;
}

// The artboards' nav sits 4 into the home bar's area, never closer than 16 to the edge.
function navBottom(insetBottom: number, minimum: number): number {
  return Math.max(insetBottom - 4, minimum);
}

/** Order and Stats show only when the venue has them. */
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
          bottom: inRound ? insets.bottom : navBottom(insets.bottom, theme.spacing.md),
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
        {centre.kind === 'join' ? (
          <JoinRing />
        ) : centre.kind === 'roundOver' ? (
          <RoundOverRing label={centre.label} />
        ) : (
          <RoundRing {...centre} />
        )}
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

function JoinRing() {
  const theme = useTheme();
  const size = theme.layout.navCentreSize;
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

function RoundOverRing({ label }: { label: string }) {
  const theme = useTheme();
  const size = theme.layout.navCentreSize;
  const { navRing, navRingRadius, navRingStroke } = theme.round;
  const centre = navRing / 2;
  return (
    <View
      accessible
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: true }}
      style={[styles.tab, { width: size, height: size }]}
    >
      <View style={[styles.tab, { width: navRing, height: navRing }]}>
        <Svg width={navRing} height={navRing} style={StyleSheet.absoluteFill}>
          <Circle
            cx={centre}
            cy={centre}
            r={navRingRadius}
            stroke={theme.colors.text}
            strokeWidth={navRingStroke}
            fill="none"
          />
        </Svg>
        <Icon name="flag" size={FLAG_SIZE} color={theme.colors.text} />
      </View>
    </View>
  );
}

const FLAG_SIZE = 22;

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
