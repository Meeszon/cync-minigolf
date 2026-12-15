import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useWindowDimensions, type HostInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import type { PodiumCardHandle } from '../podium/podium-card';
import { measureView } from '../steps/carry';
import type { FireworkHole } from './fireworks';
import { planFireworks, type FireworksPlan } from './fireworks-plan';

const MEASURE_AFTER = 500;

/** Fireworks from the podium's crown, kept off the podium and the button. */
export function useResultsFireworks(
  podiumRef: RefObject<PodiumCardHandle | null>,
  buttonRef: RefObject<HostInstance | null>,
) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const [plan, setPlan] = useState<FireworksPlan | null>(null);
  const [holes, setHoles] = useState<FireworkHole[]>([]);

  const launch = useCallback(
    async (delay: number, short: boolean) => {
      if (reduceMotion) return;
      const [crown, podiumHoles, buttonBox] = await Promise.all([
        podiumRef.current?.crown(),
        podiumRef.current?.holes(),
        measureView(buttonRef),
      ]);
      if (!crown) return;
      const buttonHole = buttonBox
        ? [{ ...buttonBox, radius: theme.layout.iconButtonSize / 2 }]
        : [];
      setHoles([...(short ? [] : (podiumHoles ?? [])), ...buttonHole]);
      setPlan(
        planFireworks({
          crownX: crown.x,
          crownY: crown.y,
          width: window.width,
          height: window.height,
          safeTop: insets.top,
          delay,
          short,
          random: Math.random,
        }),
      );
    },
    [
      buttonRef,
      insets.top,
      podiumRef,
      reduceMotion,
      theme.layout.iconButtonSize,
      window.height,
      window.width,
    ],
  );

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
  const stop = useCallback(() => {
    clearTimeout(timer.current ?? undefined);
    setPlan(null);
  }, []);

  const launchAfterReveal = useCallback(
    (revealed: number) => {
      stop();
      // Measured once the screen's glide has settled, so the crown is where it stays.
      const measureAt = Math.min(revealed, MEASURE_AFTER);
      timer.current = setTimeout(() => void launch(revealed - measureAt, false), measureAt);
    },
    [launch, stop],
  );

  return { plan, holes, launch, launchAfterReveal, stop };
}
