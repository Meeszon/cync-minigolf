import {
  withDelay,
  withTiming,
  type EntryExitAnimationFunction,
  type EntryOrExitLayoutType,
} from 'react-native-reanimated';

import type { Bezier } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';

export interface Pose {
  opacity: number;
  y?: number;
  scale?: number;
}

export interface MoveTiming {
  duration: number;
  delay?: number;
  curve: Bezier;
  jumpWhenReduced?: boolean;
}

function transformOf({ y, scale }: Pose) {
  return [
    ...(y === undefined ? [] : [{ translateY: y }]),
    ...(scale === undefined ? [] : [{ scale }]),
  ];
}

export function layoutMove(from: Pose, to: Pose, timing: MoveTiming): EntryOrExitLayoutType {
  const { duration, delay = 0, curve, jumpWhenReduced = false } = timing;
  const config = { ...(jumpWhenReduced ? {} : evenWhenReduced), duration, easing: bezier(curve) };
  const initial = { opacity: from.opacity, transform: transformOf(from) };
  const hasY = to.y !== undefined;
  const hasScale = to.scale !== undefined;
  const toY = to.y ?? 0;
  const toScale = to.scale ?? 1;
  const move: EntryExitAnimationFunction = () => {
    'worklet';
    const at = (value: number) =>
      delay > 0 ? withDelay(delay, withTiming(value, config)) : withTiming(value, config);
    return {
      initialValues: initial,
      animations: {
        opacity: at(to.opacity),
        transform: [
          ...(hasY ? [{ translateY: at(toY) }] : []),
          ...(hasScale ? [{ scale: at(toScale) }] : []),
        ],
      },
    };
  };
  return move;
}
