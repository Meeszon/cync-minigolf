import { useMemo } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { restingPose, type BallPose } from '../ball';
import { DIAL_PITCH } from './dial-pose';

export function useSeatPoses(): SharedValue<BallPose>[] {
  const rest = () => restingPose(-1000, -1000, 144, { restPitch: DIAL_PITCH, shadow: 0 });
  const a = useSharedValue(rest());
  const b = useSharedValue(rest());
  const c = useSharedValue(rest());
  const d = useSharedValue(rest());
  const e = useSharedValue(rest());
  const f = useSharedValue(rest());
  return useMemo(() => [a, b, c, d, e, f], [a, b, c, d, e, f]);
}
