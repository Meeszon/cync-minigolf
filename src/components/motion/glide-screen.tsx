// The Glide screen transition (the walkthrough's push, DESIGN.md › Motion): every view swap
// between screens. The ground stays; only the content moves, as one block:
//
// - the old content fades out moving 12 px against the way you go (140 ms),
// - the new content fades in from 24 px on the side you go to (260 ms),
// - titles go half as far. The header's round buttons stay put.
//
// The two overlap: nothing waits for the other. A tap swaps the screens at once (no delay), and
// the stack cross-fades the two screens natively (`glideStackOptions`), so the screen you leave
// stays on screen under the one you reach until that one has faded all the way in. The grounds
// and header buttons of both are the same, so that cross-fade shows only in the content.
//
// - The new content starts gliding in on its first frame: when the screen mounts (a layout
//   effect, before it is first drawn), or when it comes back into focus.
// - The old content starts gliding out on that same frame. Until then (while the next screen is
//   still being rendered) it stays as it was, so the ground is never shown on its own.
// - A screen the router takes away (a replace, or Back) is held by the stack as a still picture
//   while the new screen fades in over it (or it fades out over the new one).
//
// Under reduced motion only opacity changes.

import { useFocusEffect } from 'expo-router';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { motion } from '@/theme/tokens';

import { bezier, evenWhenReduced } from './easing';
import type { GlideDirection } from './glide';

/** The way the next screen to arrive comes in, set by the screen that leaves. */
let incoming: GlideDirection | null = null;
/** Starts the leaving screen's content gliding out; called on the next screen's first frame. */
let leaveNow: (() => void) | null = null;

/**
 * Native stack options for screens that move with the Glide: the stack cross-fades the two
 * screens for as long as the content glides in, and there is no swipe back (Back is a button).
 */
export function glideStackOptions(reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  return {
    animation: 'fade',
    animationDuration: reduceMotion ? glideReduced.in : glide.in,
    gestureEnabled: false,
  } as const;
}

export interface GlideScreen {
  /** 0 → 1 as the content comes in. */
  shown: SharedValue<number>;
  /** 0 → 1 as the content leaves. */
  gone: SharedValue<number>;
  inDir: SharedValue<number>;
  outDir: SharedValue<number>;
  reduceMotion: boolean;
  /**
   * Moves on the way you go (1 forward, -1 back): calls `navigate` (which swaps the screens) at
   * once. This screen's content glides out as the next screen's content glides in, from the side
   * you go to.
   */
  go: (dir: GlideDirection, navigate: () => void) => void;
}

const GlideContext = createContext<GlideScreen | null>(null);

/**
 * One per route: the Glide of this screen's content. Pass it to <GlideProvider> round the screen,
 * and move with `go`. The content glides in each time the screen arrives with a Glide (mounted by
 * one, or back into focus); the app's first screen simply shows.
 */
export function useGlideScreen(): GlideScreen {
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(incoming === null ? 1 : 0);
  const gone = useSharedValue(0);
  const inDir = useSharedValue<number>(incoming ?? 1);
  const outDir = useSharedValue(1);
  const leaving = useRef(false);

  const arrive = useCallback(() => {
    const dir = incoming;
    if (dir === null) return false;
    incoming = null;
    const leave = leaveNow;
    leaveNow = null;
    const { glide, glideReduced } = motion;
    leaving.current = false;
    inDir.set(dir);
    gone.set(0);
    shown.set(0);
    shown.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? glideReduced.in : glide.in,
        easing: bezier(motion.easing.out),
      }),
    );
    // The old content leaves on the same frame as this comes in.
    leave?.();
    if (__DEV__) glideTrace.arrived();
    return true;
  }, [gone, inDir, reduceMotion, shown]);

  // Mounted by a Glide: start coming in before the first frame is drawn.
  useLayoutEffect(() => {
    arrive();
    // Only on mount; coming back into focus is below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back into focus (the screen above it went away): glide in again.
  useFocusEffect(
    useCallback(() => {
      if (arrive()) return;
      if (leaving.current) {
        // Left, but came back without a Glide: show the content again.
        leaving.current = false;
        gone.set(0);
        shown.set(1);
      }
    }, [arrive, gone, shown]),
  );

  // The dev timing log: the first frame the new content shows, and the last the old one does.
  useAnimatedReaction(
    () => shown.get() > 0,
    (now, before) => {
      if (__DEV__ && now && before === false) scheduleOnRN(glideTrace.firstNewFrame, Date.now());
    },
  );
  useAnimatedReaction(
    () => gone.get() >= 1,
    (now, before) => {
      if (__DEV__ && now && before === false) scheduleOnRN(glideTrace.oldGone, Date.now());
    },
  );
  useEffect(
    () => () => {
      // Taken away while leaving: the stack holds it as a still picture under the fade.
      if (__DEV__ && leaving.current) glideTrace.oldTakenAway();
    },
    [],
  );

  const go = useCallback(
    (dir: GlideDirection, navigate: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      const { glide, glideReduced } = motion;
      outDir.set(dir);
      incoming = dir;
      leaveNow = () =>
        gone.set(
          withTiming(1, {
            ...evenWhenReduced,
            duration: reduceMotion ? glideReduced.out : glide.out,
            easing: bezier(motion.easing.out),
          }),
        );
      if (__DEV__) glideTrace.tapped(reduceMotion);
      navigate();
    },
    [gone, outDir, reduceMotion],
  );

  return useMemo(
    () => ({ shown, gone, inDir, outDir, reduceMotion, go }),
    [go, gone, inDir, outDir, reduceMotion, shown],
  );
}

/**
 * Dev-only `[timing]` log of one Glide, measured from the tap: when the next screen mounted, the
 * new content's first visible frame, the old content's last, and the gap between those two
 * (negative: they overlapped by that much, so the ground never showed on its own).
 */
const glideTrace = (() => {
  let tapAt = 0;
  let fade = 0;
  let newAt: number | null = null;
  let oldLastAt: number | null = null;
  let done = true;

  const report = () => {
    if (done || newAt === null || oldLastAt === null) return;
    done = true;
    const gap = newAt - oldLastAt;
    console.log(
      `[timing] glide: new content first frame ${newAt - tapAt} ms, old content last frame ` +
        `${oldLastAt - tapAt} ms after the tap; gap ${gap} ms` +
        (gap < 0 ? ` (overlap of ${-gap} ms)` : ''),
    );
  };

  return {
    tapped(reduceMotion: boolean) {
      tapAt = Date.now();
      fade = reduceMotion ? motion.glideReduced.in : motion.glide.in;
      newAt = null;
      oldLastAt = null;
      done = false;
    },
    arrived() {
      if (done) return;
      console.log(
        `[timing] glide: next screen mounted or in focus ${Date.now() - tapAt} ms after the tap`,
      );
    },
    firstNewFrame(at: number) {
      if (done || newAt !== null) return;
      newAt = at;
      report();
    },
    oldGone(at: number) {
      if (done || oldLastAt !== null) return;
      oldLastAt = at;
      report();
    },
    oldTakenAway() {
      if (done || oldLastAt !== null) return;
      // Held as a still picture until the stack's fade is over.
      oldLastAt = Date.now() + fade;
      report();
    },
  };
})();

export function GlideProvider({ value, children }: { value: GlideScreen; children: ReactNode }) {
  return <GlideContext value={value}>{children}</GlideContext>;
}

/** The screen's Glide, or null outside a <GlideProvider> (then nothing glides). */
export function useGlide(): GlideScreen | null {
  return use(GlideContext);
}

interface GlideViewProps extends ViewProps {
  /** How far it goes, as a share of the Glide's distances: 1 for content, 0.5 for titles. */
  k?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Content that glides with its screen. Without a <GlideProvider> it is a plain view. */
export function GlideView({ k = 1, style, children, ...props }: GlideViewProps) {
  const glide = useGlide();
  const fallback = useSharedValue(0);
  const shown = glide?.shown;
  const gone = glide?.gone ?? fallback;
  const inDir = glide?.inDir ?? fallback;
  const outDir = glide?.outDir ?? fallback;
  const travel = glide && !glide.reduceMotion ? k : 0;
  const { from, away } = motion.glide;

  const animated = useAnimatedStyle(() => {
    const s = shown ? shown.get() : 1;
    const g = gone.get();
    return {
      opacity: s * (1 - g),
      transform: [
        { translateX: travel * ((1 - s) * from * inDir.get() - g * away * outDir.get()) },
      ],
    };
  });

  return (
    <Animated.View {...props} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
