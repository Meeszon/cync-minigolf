import { BlurMask, Circle, Group, type SkImage } from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { Ball, type BallArt, type BallPose } from '../ball';
import { dialPoint } from './dial-layout';
import type { DialTrack } from './dial-motion';

export const DIAL_PRINT_SCALE = 0.671 / 0.62;

export interface DialGeometry {
  cx: number;
  cy: number;
  radius: number;
  size: number;
}

interface DialSeatProps {
  art: BallArt;
  seat: number;
  color: string;
  print: SkImage | null;
  pose: SharedValue<BallPose>;
  geo: SharedValue<DialGeometry>;
  tracks: SharedValue<DialTrack[]>;
  shadowColor: string;
  shadow: { shadowX: number; shadowY: number; shadowBlur: number; ball: number };
}

/** One ball on the dial's canvas, with its shadow. */
export const DialSeat = memo(function DialSeat({
  art,
  seat,
  color,
  print,
  pose,
  geo,
  tracks,
  shadowColor,
  shadow,
}: DialSeatProps) {
  const centre = useDerivedValue(() => {
    // Follows the roll, not the putt's nudge.
    pose.get();
    const t = tracks.get()[seat];
    const g = geo.get();
    const k = g.size / shadow.ball;
    const at = dialPoint(g.cx, g.cy, g.radius, t.angle);
    return { x: at.x + shadow.shadowX * k, y: at.y + shadow.shadowY * k };
  });
  const cx = useDerivedValue(() => centre.get().x);
  const cy = useDerivedValue(() => centre.get().y);
  const r = useDerivedValue(() => geo.get().size / 2);
  const blur = useDerivedValue(() => (shadow.shadowBlur * geo.get().size) / shadow.ball);
  const opacity = useDerivedValue(() => pose.get().opacity);
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={r} color={shadowColor} opacity={opacity}>
        <BlurMask blur={blur} style="normal" />
      </Circle>
      <Ball art={art} color={color} pose={pose} printScale={DIAL_PRINT_SCALE} print={print} />
    </Group>
  );
});
