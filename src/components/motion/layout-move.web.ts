import { Keyframe, ReduceMotion, type EntryOrExitLayoutType } from 'react-native-reanimated';

import { bezier } from './easing';
import type { MoveTiming, Pose } from './layout-move';

function frameOf({ opacity, y, scale }: Pose) {
  return {
    opacity,
    transform: [
      ...(y === undefined ? [] : [{ translateY: y }]),
      ...(scale === undefined ? [] : [{ scale }]),
    ],
  };
}

// Reanimated's web runs no worklet entering/exiting animations, only presets and keyframes.
export function layoutMove(from: Pose, to: Pose, timing: MoveTiming): EntryOrExitLayoutType {
  const { duration, delay = 0, curve, jumpWhenReduced = false } = timing;
  const frames = new Keyframe({ 0: frameOf(from), 100: frameOf(to) })
    .duration(duration)
    .delay(delay)
    .reduceMotion(jumpWhenReduced ? ReduceMotion.System : ReduceMotion.Never);
  // Per-frame easing takes only named curves on the web; easingV becomes the CSS timing function.
  return Object.assign(frames, { easingV: bezier(curve) });
}
