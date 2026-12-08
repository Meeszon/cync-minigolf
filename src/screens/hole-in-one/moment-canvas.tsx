import { BlurMask, Canvas, Circle, Group, Oval, Rect } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { Ball, glyphPrint, type BallArt, type BallPose } from '@/components/ball';
import { DIAL_PRINT_SCALE } from '@/components/dial/ball-dial';
import { useTheme } from '@/theme/theme-provider';

import { holeInOneColors } from './hole-in-one-layout';
import type { MomentContent } from './hole-in-one-view';
import {
  ballAt,
  cupCentreY,
  dimAt,
  ringAt,
  type MomentKind,
  type MomentLayout,
} from './moment-plan';
import { sinceBack, type ClockProps } from './use-moment-clock';

interface MomentCanvasProps extends ClockProps {
  active: boolean;
  /** The dial has hidden its own ball: this canvas draws it now. */
  handed: SharedValue<boolean>;
  pose: SharedValue<BallPose>;
  kind: MomentKind;
  layout: MomentLayout;
  art: BallArt | null;
  content: MomentContent | undefined;
  width: number;
  height: number;
}

/** The Skia part of the moment: the dim, the lent ball and its shadow, and the hole's ripples. */
export const MomentCanvas = memo(function MomentCanvas({
  clock,
  backAt,
  reduced,
  active,
  handed,
  pose,
  kind,
  layout,
  art,
  content,
  width,
  height,
}: MomentCanvasProps) {
  const theme = useTheme();
  const cupY = cupCentreY(layout);
  // Each derived value reads `clock` itself: Reanimated subscribes a derived value only to the
  // shared values in its own closure, not to those a helper it calls reads.
  const dimOpacity = useDerivedValue(() => {
    const c = clock.get();
    const b = backAt.get();
    return active ? dimAt(kind, reduced, Math.max(0, c), sinceBack(c, b)) : 0;
  });
  const shadowOpacity = useDerivedValue(() => {
    const c = clock.get();
    if (!active || !handed.get()) return 0;
    const ball = ballAt(kind, reduced, Math.max(0, c));
    return ball.shadow * ball.opacity;
  });
  const k = (layout.radius * 2) / theme.round.ball;
  const shadowX = useDerivedValue(() => pose.get().x + theme.round.shadowX * k);
  const shadowY = useDerivedValue(() => pose.get().y + theme.round.shadowY * k);
  const ring0 = useDerivedValue(() => ringAt(0, kind, reduced, Math.max(0, clock.get()), layout));
  const ring1 = useDerivedValue(() => ringAt(1, kind, reduced, Math.max(0, clock.get()), layout));
  const ring0Rect = useDerivedValue(() => ovalRect(ring0.get(), layout.ballX, cupY));
  const ring1Rect = useDerivedValue(() => ovalRect(ring1.get(), layout.ballX, cupY));
  const ring0Width = useDerivedValue(() => ring0.get().width);
  const ring1Width = useDerivedValue(() => ring1.get().width);
  const ring0Opacity = useDerivedValue(() => ring0.get().opacity);
  const ring1Opacity = useDerivedValue(() => ring1.get().opacity);
  const print = useMemo(() => glyphPrint(theme.venue, '1'), [theme.venue]);

  return (
    <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb" pointerEvents="none">
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        color={holeInOneColors.dim}
        opacity={dimOpacity}
      />
      {/* Mounted before any moment: when the dial lends a ball that is already still (a stroke,
          then the cup), the clock starts a frame or two after the moment arrives. */}
      {art ? (
        <Group>
          <Circle
            cx={shadowX}
            cy={shadowY}
            r={layout.radius}
            color={theme.colors.ballShadow}
            opacity={shadowOpacity}
          >
            <BlurMask blur={theme.round.shadowBlur * k} style="normal" />
          </Circle>
          <Ball
            art={art}
            color={content?.print ?? IDLE_COLOR}
            pose={pose}
            printScale={DIAL_PRINT_SCALE}
            print={print}
          />
          <Oval
            rect={ring0Rect}
            style="stroke"
            strokeWidth={ring0Width}
            color={content?.fill ?? IDLE_COLOR}
            opacity={ring0Opacity}
          />
          <Oval
            rect={ring1Rect}
            style="stroke"
            strokeWidth={ring1Width}
            color={content?.fill ?? IDLE_COLOR}
            opacity={ring1Opacity}
          />
        </Group>
      ) : null}
    </Canvas>
  );
});

// Never seen: the pose is off screen or faded out between moments.
const IDLE_COLOR = '#000000';

function ovalRect(r: { rx: number; ry: number }, cx: number, cy: number) {
  'worklet';
  return { x: cx - r.rx, y: cy - r.ry, width: 2 * r.rx, height: 2 * r.ry };
}
