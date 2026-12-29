import { useFocusEffect } from 'expo-router';
import {
  createContext,
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { Platform, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';
import type { GlideDirection } from './glide';

// The old content leaves only on the new screen's first frame, so the ground never shows alone.
let incoming: GlideDirection | null = null;
let leaveNow: (() => void) | null = null;

export function glideStackOptions(reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  return {
    animation: 'fade',
    animationDuration: reduceMotion ? glideReduced.in : glide.in,
    gestureEnabled: false,
  } as const;
}

export interface GlideScreen {
  shown: SharedValue<number>;
  gone: SharedValue<number>;
  inDir: SharedValue<number>;
  outDir: SharedValue<number>;
  arrivals: SharedValue<number>;
  reduceMotion: boolean;
  isAway: () => boolean;
  go: (dir: GlideDirection, navigate: () => void) => void;
  cover: (dir: GlideDirection) => void;
  uncover: (dir: GlideDirection) => void;
}

const GlideContext = createContext<GlideScreen | null>(null);

export function useGlideScreen(): GlideScreen {
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(incoming === null ? 1 : 0);
  const gone = useSharedValue(0);
  const inDir = useSharedValue<number>(incoming ?? 1);
  const outDir = useSharedValue(1);
  const arrivals = useSharedValue(0);
  const leaving = useRef(false);
  const covered = useRef(false);

  const arrive = useCallback(() => {
    const dir = incoming;
    if (dir === null) return false;
    incoming = null;
    const leave = leaveNow;
    leaveNow = null;
    const { glide, glideReduced } = motion;
    leaving.current = false;
    covered.current = false;
    arrivals.set((n) => n + 1);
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
    leave?.();
    return true;
  }, [arrivals, gone, inDir, reduceMotion, shown]);

  // A layout effect, so it starts before the first frame is drawn.
  useLayoutEffect(() => {
    arrive();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount; refocus is handled below
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (arrive()) return;
      if (leaving.current) {
        leaving.current = false;
        arrivals.set((n) => n + 1);
        gone.set(0);
        shown.set(1);
      }
    }, [arrivals, arrive, gone, shown]),
  );

  const go = useCallback(
    (dir: GlideDirection, navigate: () => void) => {
      if (leaving.current) return;
      leaving.current = true;
      const { glide, glideReduced } = motion;
      outDir.set(dir);
      const out = reduceMotion ? glideReduced.out : glide.out;
      const leave = () =>
        gone.set(
          withTiming(1, { ...evenWhenReduced, duration: out, easing: bezier(motion.easing.out) }),
        );
      if (Platform.OS === 'web') {
        // The web stack hides the old screen at once, so its content leaves before the route changes.
        leave();
        setTimeout(() => {
          incoming = dir;
          navigate();
        }, out);
        return;
      }
      incoming = dir;
      leaveNow = leave;
      navigate();
    },
    [gone, outDir, reduceMotion],
  );

  const cover = useCallback(
    (dir: GlideDirection) => {
      const { glide, glideReduced } = motion;
      covered.current = true;
      outDir.set(dir);
      gone.set(
        withTiming(1, {
          ...evenWhenReduced,
          duration: reduceMotion ? glideReduced.out : glide.out,
          easing: bezier(motion.easing.out),
        }),
      );
    },
    [gone, outDir, reduceMotion],
  );

  const uncover = useCallback(
    (dir: GlideDirection) => {
      const { glide, glideReduced } = motion;
      covered.current = false;
      arrivals.set((n) => n + 1);
      inDir.set(dir);
      gone.set(0);
      shown.set(0);
      shown.set(
        withDelay(
          reduceMotion ? glideReduced.gap : glide.gap,
          withTiming(1, {
            ...evenWhenReduced,
            duration: reduceMotion ? glideReduced.in : glide.in,
            easing: bezier(motion.easing.out),
          }),
        ),
      );
    },
    [arrivals, gone, inDir, reduceMotion, shown],
  );

  const isAway = useCallback(() => leaving.current || covered.current, []);

  return useMemo(
    () => ({ shown, gone, inDir, outDir, arrivals, reduceMotion, isAway, go, cover, uncover }),
    [arrivals, cover, go, gone, inDir, isAway, outDir, reduceMotion, shown, uncover],
  );
}

export function GlideProvider({ value, children }: { value: GlideScreen; children: ReactNode }) {
  return <GlideContext value={value}>{children}</GlideContext>;
}

export function useGlide(): GlideScreen | null {
  return use(GlideContext);
}

interface GlideViewProps extends ViewProps {
  k?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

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
