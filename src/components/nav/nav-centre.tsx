import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon } from '../icon';
import { bezier } from '../motion/easing';
import { FadeSwapView } from '../motion/use-fade-swap';
import type { NavCentre } from './bottom-nav';
import { useNavLayout } from './nav-layout';
import { useNavFade, useNavPress } from './nav-motion';
import { HoleNumber, ringStroke } from './nav-number';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface CentreTabProps {
  centre: NavCentre;
  /** Its page shows: the ring and glyph full white, the progress ring at its own strength. */
  current: boolean;
  onPress?: () => void;
}

/**
 * A ring with no fill and its glyph: + on Join, the hole number in a round, the flag after it. In a
 * round and after it, a quieter progress ring round it counts the holes played.
 */
export function CentreTab({ centre, current, onPress }: CentreTabProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const nav = useNavLayout();
  const lit = useNavFade(current ? 1 : 0);
  const { pressed, onPressIn, onPressOut } = useNavPress();
  const last = useLastHole(centre);
  const played = holesPlayed(centre);
  const lastPlayed = useLastPlayed(played);

  const pressStyle = useAnimatedStyle(() => {
    const p = pressed.get();
    return reduceMotion
      ? { opacity: 1 - (1 - nav.iconPressed.opacity) * p }
      : { transform: [{ scale: 1 - (1 - theme.motion.press.round) * p }] };
  });
  const ringStyle = useAnimatedStyle(() => ({
    opacity: nav.ringDim + (1 - nav.ringDim) * lit.get(),
  }));
  const glyphStyle = useAnimatedStyle(() => ({ opacity: nav.dim + (1 - nav.dim) * lit.get() }));

  return (
    <PressableScale
      press="none"
      accessibilityRole="tab"
      accessibilityLabel={centre.kind === 'join' ? copy.nav.join : centre.label}
      accessibilityState={{ selected: current }}
      disabled={!onPress}
      testID="nav-centre"
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.centred, { width: nav.height, height: nav.height }]}
    >
      <Animated.View pointerEvents="none" style={[styles.layer, pressStyle]}>
        <Animated.View style={[styles.layer, ringStyle]}>
          <Ring />
          <FadeSwapView shown={played !== null} late style={styles.layer}>
            <ProgressRing played={lastPlayed} shown={played !== null} />
          </FadeSwapView>
        </Animated.View>
        <Animated.View style={[styles.layer, glyphStyle]}>
          <FadeSwapView shown={centre.kind === 'join'} late style={styles.layer}>
            <Plus />
          </FadeSwapView>
          {last ? (
            <FadeSwapView shown={centre.kind === 'round'} late style={styles.layer}>
              <HoleNumber hole={last.hole} holes={last.holes} />
            </FadeSwapView>
          ) : null}
          <FadeSwapView shown={centre.kind === 'roundOver'} late style={styles.layer}>
            <Icon name="flag" size={nav.icon} color={theme.colors.text} />
          </FadeSwapView>
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

/** Holes played, 0 to 1, and all of them once the round is over; none to count on Join. */
export function holesPlayed(centre: NavCentre): number | null {
  if (centre.kind === 'join') return null;
  if (centre.kind === 'roundOver') return 1;
  return Math.max(0, Math.min(centre.holes, centre.hole - 1)) / centre.holes;
}

/** The progress ring keeps the round's last count while it fades out on Join. */
function useLastPlayed(played: number | null) {
  const [last, setLast] = useState(played ?? 0);
  if (played !== null && played !== last) setLast(played);
  return last;
}

/** The round's last hole stays drawn while its number fades out for another face. */
function useLastHole(centre: NavCentre) {
  const [last, setLast] = useState(
    centre.kind === 'round' ? { hole: centre.hole, holes: centre.holes } : null,
  );
  if (centre.kind === 'round' && (centre.hole !== last?.hole || centre.holes !== last.holes)) {
    setLast({ hole: centre.hole, holes: centre.holes });
  }
  return last;
}

/** The centre's own ring, full white; its layer sets how strong. */
function Ring() {
  const theme = useTheme();
  const { ring, ringStroke: stroke } = useNavLayout();
  const edge = ringStroke(stroke);
  return (
    <Svg width={ring} height={ring}>
      <Circle
        cx={ring / 2}
        cy={ring / 2}
        r={(ring - edge) / 2}
        fill="none"
        stroke={theme.colors.text}
        strokeWidth={edge}
      />
    </Svg>
  );
}

/**
 * Round the centre's ring, on the same centre: a faint track and over it the played arc from
 * 12 o'clock, clockwise, with round caps like the glyphs' lines. The caps are counted in the arc,
 * so its ends span the holes played, and no dot shows before the first hole is done.
 */
function ProgressRing({ played: to, shown }: { played: number; shown: boolean }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { progress, ringStroke: stroke } = useNavLayout();
  const edge = ringStroke(stroke);
  const c = progress.ring / 2;
  const radius = (progress.ring - edge) / 2;
  const length = 2 * Math.PI * radius;
  const capTurn = (edge / 2 / radius) * (180 / Math.PI);
  const value = useSharedValue(to);
  const wasShown = useRef(shown);

  useEffect(() => {
    // Coming in, it jumps: the arc never runs down from the last round's count as it fades in.
    const jump = reduceMotion || !wasShown.current;
    wasShown.current = shown;
    const { easing, navRing } = theme.motion;
    value.set(
      jump ? to : withTiming(to, { duration: navRing.progress, easing: bezier(easing.out) }),
    );
  }, [reduceMotion, shown, theme.motion, to, value]);

  const arc = useAnimatedProps(() => {
    const drawn = value.get() * (length + edge);
    return {
      strokeDashoffset: length - Math.max(0, drawn - edge),
      strokeOpacity: progress.played * Math.min(1, drawn / edge),
    };
  });

  return (
    <Svg testID="nav-progress" width={progress.ring} height={progress.ring}>
      <Circle
        cx={c}
        cy={c}
        r={radius}
        fill="none"
        stroke={theme.colors.text}
        strokeOpacity={progress.track}
        strokeWidth={edge}
      />
      <AnimatedCircle
        cx={c}
        cy={c}
        r={radius}
        fill="none"
        stroke={theme.colors.text}
        strokeWidth={edge}
        strokeLinecap="round"
        strokeDasharray={`${length} ${length}`}
        transform={`rotate(${capTurn - 90} ${c} ${c})`}
        animatedProps={arc}
      />
    </Svg>
  );
}

/** Lucide's plus at the side icons' size and weight. */
function Plus() {
  const theme = useTheme();
  const { icon, iconStroke } = useNavLayout();
  return (
    <Svg width={icon} height={icon} viewBox="0 0 24 24">
      <Path
        d="M12 5v14M5 12h14"
        stroke={theme.colors.text}
        strokeWidth={iconStroke}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  centred: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
