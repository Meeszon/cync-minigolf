// DEV TOOL: the ball spike (plan step 1). Plays every ball motion the App walkthrough uses on one
// or two hero balls, next to a row of flat ball dots, with a UI-thread FPS readout. Not a product
// screen: it goes once the screens that use the ball exist.

import { Canvas } from '@shopify/react-native-skia';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedProps,
  useFrameCallback,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Ball,
  BallDot,
  ballColors,
  restingPose,
  useBallArt,
  useBallMotion,
  type BallMotion,
  type BallMotionControls,
  type BallSpot,
} from '@/components/ball';
import { Ground } from '@/components/ground';
import { ThemedText } from '@/components/themed-text';
import { VenueSwitch } from '@/components/venue-switch';
import { useTheme } from '@/theme/theme-provider';

const HERO_HEIGHT = 300;
const NAMES = ['Alex', 'Sam', 'Robin', 'Jesse', 'Tyler', 'Megan'];

/** The two layouts: one hero ball (Your name's 136) or two side by side. */
function heroSpots(heroes: number, width: number): { hero: BallSpot; seat: BallSpot }[] {
  const xs = heroes === 1 ? [width / 2] : [width / 2 - 88, width / 2 + 88];
  const size = heroes === 1 ? 136 : 112;
  return xs.map((x) => ({ hero: { x, y: 120, size }, seat: { x, y: 250, size: 72 } }));
}

const random = (a: number, b: number) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);
const wobble = () => ({
  direction: sign(),
  pitch: random(0.12, 0.25) * sign(),
  roll: random(0.1, 0.22) * sign(),
});

type MotionKey =
  'sway' | 'riseAndSpin' | 'riseBack' | 'toSeat' | 'fromSeat' | 'spin' | 'roll' | 'holeInOne';

const MOTION_BUTTONS: { key: MotionKey; label: string }[] = [
  { key: 'sway', label: 'Sway' },
  { key: 'riseAndSpin', label: 'Rise + spin' },
  { key: 'riseBack', label: 'Rise back' },
  { key: 'toSeat', label: 'To seat' },
  { key: 'fromSeat', label: 'From seat' },
  { key: 'spin', label: 'Putt spin' },
  { key: 'roll', label: 'Roll' },
  { key: 'holeInOne', label: 'Hole in one' },
];

/** A motion for one hero ball, with the walkthrough's randomness (spin direction, wobble). */
function motionFor(
  key: MotionKey,
  spot: { hero: BallSpot; seat: BallSpot },
  rollSide: number,
): BallMotion {
  const { hero, seat } = spot;
  switch (key) {
    case 'sway':
      return { type: 'sway' };
    case 'riseAndSpin':
      return { type: 'riseAndSpin', to: hero, wobble: wobble() };
    case 'riseBack':
      return { type: 'riseBack', to: seat, wobble: wobble() };
    case 'toSeat':
      return { type: 'toSeat', to: seat };
    case 'fromSeat':
      return { type: 'fromSeat', to: hero };
    case 'spin':
      return {
        type: 'spin',
        turns: Math.random() < 0.3 ? 2 : 1,
        heading: (Math.random() < 0.5 ? 0 : Math.PI) + random(-0.5, 0.5),
        tilt: random(-0.25, 0.25),
      };
    case 'roll':
      return { type: 'roll', distance: rollSide * 60 };
    case 'holeInOne':
      return { type: 'holeInOne' };
  }
}

export default function BallSpikeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const art = useBallArt();
  const [heroes, setHeroes] = useState(1);
  const [dots, setDots] = useState(6);
  const [looping, setLooping] = useState(false);
  const loopRef = useRef(false);

  const spots = heroSpots(heroes, width);
  const [poseA, motionA] = useBallMotion(restingPose(spots[0].hero.x, 120, spots[0].hero.size));
  const [poseB, motionB] = useBallMotion(restingPose(width / 2 + 88, 120, 112));
  const balls = [
    { pose: poseA, motion: motionA, color: ballColors[0].print },
    { pose: poseB, motion: motionB, color: ballColors[1].print },
  ].slice(0, heroes);

  const rollSide = useRef([1, 1]);

  function nextMotion(key: MotionKey, i: number): BallMotion {
    const side = rollSide.current[i];
    if (key === 'roll') rollSide.current[i] = -side;
    return motionFor(key, heroSpots(heroes, width)[i], side);
  }

  function play(key: MotionKey) {
    loopRef.current = false;
    setLooping(false);
    balls.forEach(({ motion }, i) => {
      if (key === 'holeInOne') {
        // After the drop, the ball comes back to its spot for the next try.
        motion.play(nextMotion(key, i), () => {
          const { hero } = heroSpots(heroes, width)[i];
          setTimeout(() => motion.place(restingPose(hero.x, hero.y, hero.size)), 600);
        });
      } else {
        motion.play(nextMotion(key, i));
      }
    });
  }

  /** Keeps every hero ball busy: putts and rolls back to back, for the FPS readout. */
  function loop(motion: BallMotionControls, i: number, step: number) {
    if (!loopRef.current) return;
    const key: MotionKey = step % 3 === 0 ? 'spin' : 'roll';
    motion.play(nextMotion(key, i), () => loop(motion, i, step + 1));
  }

  function toggleLoop() {
    const on = !loopRef.current;
    loopRef.current = on;
    setLooping(on);
    balls.forEach(({ motion }, i) => (on ? loop(motion, i, 0) : motion.stop()));
  }

  function reset(count = heroes) {
    loopRef.current = false;
    setLooping(false);
    rollSide.current = [1, 1];
    const next = heroSpots(count, width);
    [motionA, motionB].forEach((motion, i) => {
      const spot = next[Math.min(i, next.length - 1)].hero;
      motion.place(restingPose(spot.x, spot.y, spot.size));
    });
  }

  return (
    <View style={styles.screen}>
      <Ground />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + theme.spacing.xs,
            paddingBottom: insets.bottom + theme.spacing.xs,
            gap: theme.spacing.sm,
          },
        ]}
      >
        <View style={[styles.header, { paddingHorizontal: theme.layout.screenInset }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={8}
            onPress={() => router.back()}
            style={[
              styles.back,
              {
                backgroundColor: theme.colors.buttonFill,
                borderColor: theme.colors.buttonEdge,
                borderRadius: theme.radii.pill,
              },
            ]}
          >
            <ThemedText variant="caps">Back</ThemedText>
          </Pressable>
          <View style={styles.headerText}>
            <ThemedText variant="caps" color={theme.colors.textTertiary}>
              Dev tool
            </ThemedText>
            <ThemedText variant="button" accessibilityRole="header">
              Ball spike
            </ThemedText>
          </View>
        </View>
        <View style={{ paddingHorizontal: theme.layout.screenInset }}>
          <FpsReadout />
        </View>

        <View
          accessible
          accessibilityLabel={`${heroes} hero balls`}
          style={{ height: HERO_HEIGHT }}
        >
          {art ? (
            <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb" pointerEvents="none">
              {balls.map(({ pose, color }, i) => (
                <Ball key={i} art={art} pose={pose} color={color} />
              ))}
            </Canvas>
          ) : null}
        </View>

        <View
          style={[
            styles.dots,
            { gap: theme.spacing.xs, paddingHorizontal: theme.layout.screenInset },
          ]}
        >
          {ballColors.slice(0, dots).map((ball, i) => (
            <BallDot key={ball.name} color={ball.fill} size={32} initial={NAMES[i].charAt(0)} />
          ))}
        </View>

        <View
          style={[
            styles.controls,
            { gap: theme.spacing.xs, paddingHorizontal: theme.layout.screenInset },
          ]}
        >
          <View style={[styles.row, { gap: theme.spacing.xs }]}>
            <Segmented
              label="Hero balls"
              options={[1, 2]}
              value={heroes}
              onChange={(n) => {
                setHeroes(n);
                reset(n);
              }}
            />
            <Segmented
              label="Dots"
              options={[0, 1, 2, 3, 4, 5, 6]}
              value={dots}
              onChange={setDots}
            />
          </View>
          <View style={[styles.grid, { gap: theme.spacing.xs }]}>
            {MOTION_BUTTONS.map(({ key, label }) => (
              <ChipButton key={key} label={label} onPress={() => play(key)} />
            ))}
            <ChipButton
              label={looping ? 'Stop loop' : 'Loop putts'}
              selected={looping}
              onPress={toggleLoop}
            />
            <ChipButton label="Reset" onPress={() => reset()} />
          </View>
          <VenueSwitch />
        </View>
      </View>
    </View>
  );
}

/**
 * Frames per second on the UI thread, where the balls are driven. Shows the average over the last
 * half second, the slowest frame in it, and the frames dropped since the screen opened. Paused
 * while the screen is not focused.
 */
function FpsReadout() {
  const theme = useTheme();
  const focused = useIsFocused();
  const text = useSharedValue('-- fps');
  const stats = useSharedValue({ frames: 0, time: 0, worst: 0, dropped: 0 });

  const counter = useFrameCallback(({ timeSincePreviousFrame: dt }) => {
    'worklet';
    if (dt === null) return;
    const w = stats.get();
    w.frames += 1;
    w.time += dt;
    w.worst = Math.max(w.worst, dt);
    // A frame that took more than 1.5 refreshes at 60 Hz dropped at least one.
    if (dt > 25) w.dropped += Math.round(dt / 16.67) - 1;
    if (w.time >= 500) {
      text.set(
        `${Math.round((w.frames * 1000) / w.time)} fps · max ${Math.round(w.worst)} ms · ${w.dropped} dropped`,
      );
      w.frames = 0;
      w.time = 0;
      w.worst = 0;
    }
  }, false);

  useEffect(() => {
    counter.setActive(focused);
  }, [counter, focused]);

  const animatedProps = useAnimatedProps(() => ({ text: text.get(), defaultValue: text.get() }));

  return (
    <AnimatedTextInput
      editable={false}
      accessibilityLabel="Frames per second"
      animatedProps={animatedProps}
      style={[theme.text.caps, styles.fps, { color: theme.colors.text }]}
    />
  );
}

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

function Segmented<T extends number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[
        styles.segmented,
        {
          backgroundColor: theme.colors.buttonFill,
          borderColor: theme.colors.buttonEdge,
          borderRadius: theme.radii.pill,
        },
      ]}
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${label}: ${option}`}
            onPress={() => onChange(option)}
            style={[
              styles.segment,
              {
                borderRadius: theme.radii.pill,
                backgroundColor: selected ? theme.colors.primaryFill : 'transparent',
              },
            ]}
          >
            <ThemedText variant="caps" color={selected ? theme.colors.ink : theme.colors.text}>
              {option}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

function ChipButton({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.colors.primaryFill : theme.colors.buttonFill,
          borderColor: theme.colors.buttonEdge,
          borderRadius: theme.radii.pill,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      <ThemedText variant="caps" color={selected ? theme.colors.ink : theme.colors.text}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  back: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  fps: {
    padding: 0,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 32,
  },
  controls: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  row: {
    flexDirection: 'row',
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 2,
  },
  segment: {
    minWidth: 30,
    minHeight: 40,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
