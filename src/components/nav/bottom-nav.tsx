import { useEffect, type ReactNode } from 'react';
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
import { Icon, type IconName } from '../icon';
import { bezier, evenWhenReduced } from '../motion/easing';
import { FadeSwapView } from '../motion/use-fade-swap';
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
      /** While the round's own page shows; not a button before the round starts. */
      onPress?: () => void;
    };

interface BottomNavProps {
  centre: NavCentre;
  /** The tab that is open; the centre then leads back. */
  active?: 'order' | 'stats' | 'scores';
  onCentre?: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  onScores?: () => void;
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

/** Order and Stats show only when the venue has them; once a round has started, Scores takes Stats' place. */
export function BottomNav({
  centre,
  active,
  onCentre,
  onOrder,
  onStats,
  onScores,
  style,
  inert = false,
  orderBadge: couponWaits = false,
}: BottomNavProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { features } = theme.venue;
  const inRound = centre.kind === 'round';
  const tab = inRound ? theme.round.navTab : theme.layout.navTabSize;
  const tabOpacity = inRound ? theme.roundFade.tab : inactiveTabOpacity;
  const onOrderPage = active === 'order';
  const orderBadge = couponWaits && !onOrderPage;
  const centreColumn = inRound ? { width: theme.round.navCentreColumn, flex: 0 } : null;
  const scoresTab = inRound && centre.started;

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
          <NavTab
            icon="order"
            label={
              orderBadge ? 'Order food and drinks, free coupon waiting' : 'Order food and drinks'
            }
            size={tab}
            dim={tabOpacity}
            open={onOrderPage}
            testID="nav-order"
            onPress={onOrder}
          >
            <OrderBadge shown={orderBadge} />
          </NavTab>
        ) : null}
      </View>
      <View style={[styles.cell, centreColumn]}>
        <CentreTab
          centre={centre}
          selected={!active}
          opacity={active ? tabOpacity : 1}
          onPress={active ? onCentre : inRound && centre.started ? centre.onPress : undefined}
        />
      </View>
      <View style={styles.cell}>
        {features.stats ? (
          <FadeSwapView shown={!scoresTab}>
            <NavTab
              icon="stats"
              label="Stats"
              size={tab}
              dim={tabOpacity}
              open={active === 'stats'}
              testID="nav-stats"
              onPress={onStats}
            />
          </FadeSwapView>
        ) : null}
        {inRound ? (
          <FadeSwapView shown={scoresTab} late style={styles.over}>
            <NavTab
              icon="listOrdered"
              label="Scores"
              size={tab}
              dim={tabOpacity}
              open={active === 'scores'}
              testID="nav-scores"
              onPress={onScores}
            />
          </FadeSwapView>
        ) : null}
      </View>
    </Animated.View>
  );
}

function NavTab({
  icon,
  label,
  size,
  dim,
  open,
  testID,
  onPress,
  children,
}: {
  icon: IconName;
  label: string;
  size: number;
  dim: number;
  /** Its page shows: lit, and not a button. */
  open: boolean;
  testID: string;
  onPress?: () => void;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const fade = useTabOpacity(open ? 1 : dim);
  return (
    <Animated.View style={fade}>
      <PressableScale
        press="round"
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: open }}
        disabled={open || !onPress}
        testID={testID}
        onPress={onPress}
        style={[styles.tab, { width: size, height: size }]}
      >
        <Icon name={icon} size={24} color={theme.colors.text} />
        {children}
      </PressableScale>
    </Animated.View>
  );
}

/** Lighting up and dimming fade; the first value shows at once. */
function useTabOpacity(to: number) {
  const theme = useTheme();
  const opacity = useSharedValue(to);
  useEffect(() => {
    opacity.set(
      withTiming(to, {
        ...evenWhenReduced,
        duration: theme.motion.navTab,
        easing: bezier(theme.motion.cssEaseOut),
      }),
    );
  }, [opacity, theme.motion, to]);
  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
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

interface CentreTabProps {
  centre: NavCentre;
  selected: boolean;
  opacity: number;
  onPress?: () => void;
}

function CentreTab({ centre, selected, opacity, onPress }: CentreTabProps) {
  const theme = useTheme();
  const size = centre.kind === 'round' ? theme.round.navCentre : theme.layout.navCentreSize;
  const fade = useTabOpacity(opacity);
  return (
    <Animated.View style={fade}>
      <PressableScale
        press={onPress ? 'round' : 'none'}
        accessibilityRole="tab"
        accessibilityLabel={centre.kind === 'join' ? 'Join a round' : centre.label}
        accessibilityState={{ selected }}
        disabled={!onPress}
        testID="nav-centre"
        onPress={onPress}
        style={[styles.tab, { width: size, height: size }]}
      >
        {centre.kind === 'join' ? (
          <JoinRing />
        ) : centre.kind === 'roundOver' ? (
          <RoundOverRing />
        ) : (
          <NumberRing hole={centre.hole} holes={centre.holes} started={centre.started} />
        )}
      </PressableScale>
    </Animated.View>
  );
}

function JoinRing() {
  const theme = useTheme();
  const dash = (2 * Math.PI * 24) / 32;
  return (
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
  );
}

function RoundOverRing() {
  const theme = useTheme();
  const { navRing, navRingRadius, navRingStroke } = theme.round;
  const centre = navRing / 2;
  return (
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
  over: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
