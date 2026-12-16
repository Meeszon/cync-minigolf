import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon, type IconName } from '../icon';
import { bezier, evenWhenReduced } from '../motion/easing';
import { useFadeSwap } from '../motion/use-fade-swap';
import { useScreenInsets } from '../screen/use-screen-size';
import { CentreTab } from './nav-centre';
import { useNavLayout } from './nav-layout';
import { useNavFade, useNavPress } from './nav-motion';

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

/** How far the nav's top stands above the screen's bottom edge: the room content keeps clear. */
export function useBottomNavSpace(): number {
  return useNavBottom() + useNavLayout().height;
}

/** How far the nav's bottom stands above the screen's: on the home bar's area, lifted. */
export function useNavBottom(): number {
  const { layout } = useTheme();
  return useScreenInsets().bottom + layout.nav.lift;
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
  const copy = useCopy();
  const theme = useTheme();
  const nav = useNavLayout();
  const { features } = theme.venue;
  const bottom = useNavBottom();
  const inRound = centre.kind === 'round';
  const onOrderPage = active === 'order';
  const orderBadge = couponWaits && !onOrderPage;
  const scoresTab = inRound && centre.started && active !== 'stats';

  return (
    <Animated.View
      accessibilityRole="tablist"
      accessibilityLabel={copy.nav.main}
      pointerEvents={inert ? 'none' : 'auto'}
      style={[
        styles.nav,
        {
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          bottom,
          height: nav.height,
        },
        style,
      ]}
    >
      <View style={styles.cell}>
        {features.order ? (
          <SideTab
            label={orderBadge ? copy.nav.orderCoupon : copy.nav.order}
            lit={onOrderPage}
            testID="nav-order"
            onPress={onOrder}
            badge={<OrderBadge shown={orderBadge} />}
          >
            <Icon name="order" size={nav.icon} color={theme.colors.text} />
          </SideTab>
        ) : null}
      </View>
      <View style={styles.centreCell}>
        <CentreTab
          centre={centre}
          current={!active}
          onPress={active ? onCentre : inRound && centre.started ? centre.onPress : undefined}
        />
      </View>
      <View style={styles.cell}>
        {features.stats || scoresTab ? (
          <SideTab
            label={scoresTab ? copy.nav.scores : copy.nav.stats}
            lit={active === (scoresTab ? 'scores' : 'stats')}
            testID={scoresTab ? 'nav-scores' : 'nav-stats'}
            onPress={scoresTab ? onScores : onStats}
          >
            <SwapIcon name="stats" shown={!scoresTab} />
            <SwapIcon name="listOrdered" shown={scoresTab} late />
          </SideTab>
        ) : null}
      </View>
    </Animated.View>
  );
}

interface SideTabProps {
  label: string;
  /** Its page shows: full white with a dot under it, and not a button. */
  lit: boolean;
  testID: string;
  onPress?: () => void;
  badge?: ReactNode;
  children: ReactNode;
}

/** A bare line icon in a square as tall as the row; the icon dips while held. */
function SideTab({ label, lit, testID, onPress, badge, children }: SideTabProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const nav = useNavLayout();
  const from = theme.motion.navDot.from;
  const light = useNavFade(lit ? 1 : 0);
  const { pressed, onPressIn, onPressOut } = useNavPress();

  const iconStyle = useAnimatedStyle(() => {
    const p = pressed.get();
    const { opacity, scale } = nav.iconPressed;
    return {
      opacity: (nav.dim + (1 - nav.dim) * light.get()) * (1 - (1 - opacity) * p),
      transform: [{ scale: reduceMotion ? 1 : 1 - (1 - scale) * p }],
    };
  });
  const dotStyle = useAnimatedStyle(() => ({
    opacity: light.get(),
    transform: [{ scale: reduceMotion ? 1 : from + (1 - from) * light.get() }],
  }));

  return (
    <PressableScale
      press="none"
      accessibilityRole="tab"
      accessibilityLabel={label}
      aria-selected={lit}
      disabled={lit || !onPress}
      testID={testID}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.tab, { width: nav.height, height: nav.height }]}
    >
      <Animated.View pointerEvents="none" style={[styles.layer, iconStyle]}>
        {children}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dot,
          {
            top: (nav.height + nav.icon) / 2 + nav.dotGap,
            left: (nav.height - nav.dot) / 2,
            width: nav.dot,
            height: nav.dot,
            borderRadius: nav.dot / 2,
            backgroundColor: theme.colors.text,
          },
          dotStyle,
        ]}
      />
      {badge}
    </PressableScale>
  );
}

/** Stats and Scores share one tab; only the icon cross-fades. */
function SwapIcon({ name, shown, late }: { name: IconName; shown: boolean; late?: boolean }) {
  const theme = useTheme();
  const { icon } = useNavLayout();
  const fade = useFadeSwap(shown, { late });
  return (
    <Animated.View pointerEvents="none" style={[styles.layer, fade]}>
      <Icon name={name} size={icon} color={theme.colors.text} />
    </Animated.View>
  );
}

/** The coupon's dot, full white beside the icon; pops in, fades under Reduce Motion. */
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
  const { height, badge, badgeOffset } = useNavLayout();
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.dot,
        {
          top: height / 2 - badgeOffset - badge / 2,
          left: height / 2 + badgeOffset - badge / 2,
          width: badge,
          height: badge,
          borderRadius: badge / 2,
          backgroundColor: theme.colors.text,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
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
  // A width, never a flex basis: Yoga keeps one it already holds (DECISIONS, 15 Dec).
  centreCell: {
    width: `${100 / 3}%`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
  },
});
