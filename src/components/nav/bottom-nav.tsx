import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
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
import { useFadeSwap } from '../motion/use-fade-swap';
import { CupFlag, CupNumber, CupPlus, NavCup } from './nav-cup';
import { useNavPress, useTabOpacity } from './nav-motion';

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

const THIRD = `${100 / 3}%` as const;

/** Join's and Return balls' nav: how far its top stands above the screen's bottom edge. */
export function useBottomNavSpace(): number {
  return useNavBottom(false) + useTheme().layout.navHeight;
}

/**
 * How far the nav's bottom stands above the screen's. The artboards put the round's on the home
 * bar's area and the others 4 into it, never closer than 16 to the edge; every nav is lifted from there.
 */
export function useNavBottom(inRound: boolean): number {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const base = inRound ? bottom : Math.max(bottom - 4, theme.spacing.md);
  return base + theme.layout.navLift;
}

/**
 * Order and Stats show only when the venue has them. Once a round has started, Scores takes Stats'
 * place, except on Stats itself (opened before the start).
 */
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
  const { features } = theme.venue;
  const inRound = centre.kind === 'round';
  const bottom = useNavBottom(inRound);
  const tab = inRound ? theme.round.navTab : theme.layout.navTabSize;
  const tabOpacity = inRound ? theme.roundFade.tab : inactiveTabOpacity;
  const onOrderPage = active === 'order';
  const orderBadge = couponWaits && !onOrderPage;
  // Always a width: Yoga caches a flex basis, so a reused nav on flex: 1 kept the round's 140.
  const centreColumn = { width: inRound ? theme.round.navCentreColumn : THIRD, flex: 0 };
  const scoresTab = inRound && centre.started && active !== 'stats';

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
          bottom,
          height: inRound ? theme.round.navHeight : theme.layout.navHeight,
        },
        style,
      ]}
    >
      <View style={styles.cell}>
        {features.order ? (
          <NavTab
            label={
              orderBadge ? 'Order food and drinks, free coupon waiting' : 'Order food and drinks'
            }
            size={tab}
            dim={tabOpacity}
            open={onOrderPage}
            testID="nav-order"
            onPress={onOrder}
          >
            <Icon name="order" size={24} color={theme.colors.text} />
            <OrderBadge shown={orderBadge} />
          </NavTab>
        ) : null}
      </View>
      <View style={[styles.cell, centreColumn]}>
        <CentreTab
          centre={centre}
          selected={!active}
          onPress={active ? onCentre : inRound && centre.started ? centre.onPress : undefined}
        />
      </View>
      <View style={styles.cell}>
        {features.stats || scoresTab ? (
          <NavTab
            label={scoresTab ? 'Scores' : 'Stats'}
            size={tab}
            dim={tabOpacity}
            open={active === (scoresTab ? 'scores' : 'stats')}
            testID={scoresTab ? 'nav-scores' : 'nav-stats'}
            onPress={scoresTab ? onScores : onStats}
          >
            <SwapIcon name="stats" shown={!scoresTab} />
            <SwapIcon name="listOrdered" shown={scoresTab} late />
          </NavTab>
        ) : null}
      </View>
    </Animated.View>
  );
}

// The tab is its cell's only child, so the cell centres its fixed size.
function NavTab({
  label,
  size,
  dim,
  open,
  testID,
  onPress,
  children,
}: {
  label: string;
  size: number;
  dim: number;
  /** Its page shows: lit, and not a button. */
  open: boolean;
  testID: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useTabOpacity(open ? 1 : dim);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const { pressed, onPressIn, onPressOut } = useNavPress();
  const dipped = theme.layout.navIconPressed;
  const dip = useAnimatedStyle(() => {
    const p = pressed.get();
    return {
      opacity: 1 - (1 - dipped.opacity) * p,
      transform: [{ scale: reduceMotion ? 1 : 1 - (1 - dipped.scale) * p }],
    };
  });
  return (
    <PressableScale
      press="none"
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: open }}
      disabled={open || !onPress}
      testID={testID}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.tab, { width: size, height: size }, fade]}
    >
      <Animated.View pointerEvents="none" style={[styles.icon, dip]}>
        {children}
      </Animated.View>
    </PressableScale>
  );
}

/** Stats and Scores share one tab; only the icon cross-fades. */
function SwapIcon({ name, shown, late }: { name: IconName; shown: boolean; late?: boolean }) {
  const theme = useTheme();
  const fade = useFadeSwap(shown, { late });
  return (
    <Animated.View pointerEvents="none" style={[styles.icon, fade]}>
      <Icon name={name} size={24} color={theme.colors.text} />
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

interface CentreTabProps {
  centre: NavCentre;
  selected: boolean;
  onPress?: () => void;
}

// A hole doesn't shrink when pressed: the dish deepens and its glyph sinks.
function CentreTab({ centre, selected, onPress }: CentreTabProps) {
  const theme = useTheme();
  const size = theme.layout.navCentreSize;
  const { pressed, onPressIn, onPressOut } = useNavPress();
  return (
    <PressableScale
      press="none"
      accessibilityRole="tab"
      accessibilityLabel={centre.kind === 'join' ? 'Join a round' : centre.label}
      accessibilityState={{ selected }}
      disabled={!onPress}
      testID="nav-centre"
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.tab, { width: size, height: size }]}
    >
      <NavCup dimmed={!selected} pressed={pressed}>
        {centre.kind === 'join' ? (
          <CupPlus />
        ) : centre.kind === 'roundOver' ? (
          <CupFlag />
        ) : (
          <CupNumber hole={centre.hole} holes={centre.holes} />
        )}
      </NavCup>
    </PressableScale>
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
  icon: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
