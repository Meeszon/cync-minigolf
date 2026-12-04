import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { inactiveTabOpacity } from '@/theme/tokens';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';

/** The centre of the nav, the round's place in the app. */
export type NavCentre = { kind: 'join' };
// Later: { kind: 'round', hole, started, onScorecard } for the Number ring (Round not started,
// In round, Scores).

interface BottomNavProps {
  centre: NavCentre;
  onOrder?: () => void;
  onStats?: () => void;
  /** Fades the nav away, e.g. while the number pad is up. */
  style?: AnimatedStyle<ViewStyle>;
  /** Not tappable (while it is faded away). */
  inert?: boolean;
}

/**
 * The main nav at the bottom: Order on the left, the round in the centre, Stats on the right.
 * Order and Stats show only when the venue has them.
 */
export function BottomNav({ centre, onOrder, onStats, style, inert = false }: BottomNavProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { features } = theme.venue;
  const tab = theme.layout.navTabSize;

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
          // 30 px from the bottom of the artboard, whose home indicator area is 34.
          bottom: Math.max(insets.bottom - 4, theme.spacing.md),
          height: theme.layout.navHeight,
        },
        style,
      ]}
    >
      <View style={styles.cell}>
        {features.order ? (
          <PressableScale
            press="round"
            accessibilityRole="tab"
            accessibilityLabel="Order food and drinks"
            onPress={onOrder}
            style={[styles.tab, { width: tab, height: tab, opacity: inactiveTabOpacity }]}
          >
            <Icon name="order" size={24} color={theme.colors.text} />
          </PressableScale>
        ) : null}
      </View>
      <View style={styles.cell}>{centre.kind === 'join' ? <JoinRing /> : null}</View>
      <View style={styles.cell}>
        {features.stats ? (
          <PressableScale
            press="round"
            accessibilityRole="tab"
            accessibilityLabel="Stats"
            onPress={onStats}
            style={[styles.tab, { width: tab, height: tab, opacity: inactiveTabOpacity }]}
          >
            <Icon name="stats" size={24} color={theme.colors.text} />
          </PressableScale>
        ) : null}
      </View>
    </Animated.View>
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
