import {
  BlurMask,
  Circle,
  FilterMode,
  Group,
  ImageShader,
  MipmapMode,
  Oval,
  RadialGradient,
  Rect,
  Shader,
  vec,
  type SkImage,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { PixelRatio } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { BallArt } from './ball-art';
import { CUP_BAND, CUP_DROP, CUP_SQUASH } from './ball-shader';
import { DIMPLE_MAP_HEIGHT, DIMPLE_MAP_WIDTH } from './dimples';
import type { BallPose } from './pose';
import { PRINT_PIXELS } from './print-layout';
import { ballRotation } from './sphere';

interface BallProps {
  /** From useBallArt(): the shader, dimples and the venue's prints. */
  art: BallArt;
  /** The ball's colour: its print, e.g. '#0B6FD8' for the blue ball. */
  color: string;
  /** Where the ball is and how it is turned. A motion (useBallMotion) writes it. */
  pose: SharedValue<BallPose>;
  /**
   * The print's size against the walkthrough's default (0.62 of the radius each side). The In round
   * dial prints 0.671: 1.082.
   */
  printScale?: number;
  /** What is printed on the 3D ball instead of the venue's mark: a putt count or an initial. */
  print?: SkImage | null;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const dimpleSampling = { filter: FilterMode.Nearest, mipmap: MipmapMode.None };
const printSampling = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

const SHADOW_COLORS = ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.16)', 'rgba(0,0,0,0)'];
const SHADOW_POSITIONS = [0, 0.45, 0.72];
const CUP_WHITE = '#F2F5F0';
const CUP_DARK = '#121714';

/**
 * The golf ball: a 2D shader sphere in Skia, with its soft shadow and, on Hole in one, the cup it
 * sinks into. Draw it inside a Skia <Canvas colorSpace="srgb"> (the dimple map is data, and must
 * not be colour managed). Everything follows `pose` on the UI thread: a ball that is not moving
 * does no work at all, and React never re-renders per frame.
 */
export function Ball({ art, color, pose, printScale = 1, print }: BallProps) {
  const printColor = useMemo(() => rgb(color), [color]);
  const pixelRatio = PixelRatio.get();

  const uniforms = useDerivedValue(() => {
    const p = pose.get();
    const r = p.size / 2;
    const m = ballRotation(
      new Array<number>(9),
      p.yaw,
      p.pitch,
      p.roll,
      p.restPitch,
      p.turnX,
      p.turnY,
      p.turnZ,
      p.turnAngle,
    );
    return {
      center: vec(p.x, p.y - p.lift + (1 - p.sink) * CUP_DROP * r),
      radius: r,
      pixelRadius: r * pixelRatio,
      ballFromView: m,
      printColor,
      // The flat mark may print at another size than the 3D ball's (a player row's seat ball).
      printScale: printScale * (1 + (p.seatMark - 1) * p.flat),
      flatness: p.flat,
      opacity: p.opacity,
      sink: p.sink,
      hole: p.hole,
      dimpleSize: [DIMPLE_MAP_WIDTH, DIMPLE_MAP_HEIGHT],
      printPixels: PRINT_PIXELS,
    };
  });

  const ballRect = useDerivedValue(() => {
    const p = pose.get();
    const r = p.size / 2 + 1;
    const cy = p.y - p.lift + (1 - p.sink) * CUP_DROP * (p.size / 2);
    return { x: p.x - r, y: cy - r, width: 2 * r, height: 2 * r };
  });

  // The soft shadow on the ground, 160 × 28 under a 220 ball, further below a bigger ball. It
  // shrinks and fades as the ball lifts, and goes as the ball turns flat.
  const shadowTransform = useDerivedValue(() => {
    const p = pose.get();
    const k = Math.max(0.4, 1 - p.lift / 70);
    const gap = Math.max(4, 18 + ((p.size - 136) / 84) * 22);
    return [
      { translateX: p.x },
      { translateY: p.y + p.size / 2 + gap },
      { scaleX: (p.size / 220) * 80 * k },
      { scaleY: (p.size / 220) * 14 * k },
    ];
  });
  const shadowOpacity = useDerivedValue(() => {
    const p = pose.get();
    return p.shadow * p.opacity * (1 - p.flat) * Math.max(0.35, 1 - p.lift / 60);
  });

  // The flat seat ball's own drop shadow: 0 size/30 size/9 rgba(0,0,0,0.14).
  const seatTransform = useDerivedValue(() => {
    const p = pose.get();
    return [{ translateX: p.x }, { translateY: p.y - p.lift + p.size / 30 }, { scale: p.size / 2 }];
  });
  const seatOpacity = useDerivedValue(() => 0.14 * pose.get().flat * pose.get().opacity);

  // The cup: an ellipse on the ground under the ball, seen at the camera's tilt.
  const cupTransform = useDerivedValue(() => {
    const p = pose.get();
    const r = p.size / 2;
    return [
      { translateX: p.x },
      { translateY: p.y + CUP_DROP * r },
      { scaleX: p.hole * r },
      { scaleY: p.hole * r * CUP_SQUASH },
    ];
  });
  const cupOpacity = useDerivedValue(() => (pose.get().hole > 0.01 ? 1 : 0));
  // In the cup's unit space: how far down the white band and the dark show.
  const cupBand = useDerivedValue(() => {
    const p = pose.get();
    const k = p.hole > 0.01 ? CUP_DROP / (p.hole * CUP_SQUASH) : 0;
    return { lip: 0.08 * k, band: CUP_BAND * k };
  });
  const whiteRect = useDerivedValue(() => ({
    x: -1,
    y: -1 + cupBand.get().lip,
    width: 2,
    height: 2,
  }));
  const darkRect = useDerivedValue(() => ({
    x: -1,
    y: -1 + cupBand.get().band,
    width: 2,
    height: 2,
  }));

  return (
    <Group>
      <Group
        transform={cupTransform}
        opacity={cupOpacity}
        clip={{ rect: { x: -1, y: -1, width: 2, height: 2 }, rx: 1, ry: 1 }}
      >
        <Oval rect={{ x: -1, y: -1, width: 2, height: 2 }} color={art.cupEdge} />
        <Oval rect={whiteRect} color={CUP_WHITE} />
        <Oval rect={darkRect} color={CUP_DARK} />
      </Group>
      <Group transform={shadowTransform} opacity={shadowOpacity}>
        <Rect x={-1} y={-1} width={2} height={2}>
          <RadialGradient
            c={vec(0, 0)}
            r={Math.SQRT2}
            colors={SHADOW_COLORS}
            positions={SHADOW_POSITIONS}
          />
        </Rect>
      </Group>
      <Group transform={seatTransform} opacity={seatOpacity}>
        <Circle cx={0} cy={0} r={1} color="black">
          <BlurMask blur={1 / 9} style="normal" />
        </Circle>
      </Group>
      <Rect rect={ballRect}>
        <Shader source={art.effect} uniforms={uniforms}>
          <ImageShader image={art.dimples} tx="clamp" ty="clamp" sampling={dimpleSampling} />
          <ImageShader image={print ?? art.print} tx="clamp" ty="clamp" sampling={printSampling} />
          <ImageShader image={art.seatPrint} tx="clamp" ty="clamp" sampling={printSampling} />
        </Shader>
      </Rect>
    </Group>
  );
}
