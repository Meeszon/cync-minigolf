import {
  ClipOp,
  PaintStyle,
  Picture,
  Skia,
  StrokeCap,
  StrokeJoin,
} from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';

import { Canvas } from '@/components/skia-canvas';

import { FIREWORKS, sparkAt, sparkLook, streakAt, type FireworksPlan } from './fireworks-plan';

export interface FireworkHole {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

const MAX_STEP = 0.05;
const TAIL = 0.22;

function easeOutCubic(t: number) {
  'worklet';
  return 1 - Math.pow(1 - t, 3);
}

interface FireworksProps {
  plan: FireworksPlan | null;
  holes: readonly FireworkHole[];
}

export function Fireworks({ plan, holes }: FireworksProps) {
  const { width, height } = useWindowDimensions();
  const clock = useSharedValue(-1);
  const current = useSharedValue<FireworksPlan | null>(null);
  const cutouts = useSharedValue<readonly FireworkHole[]>(holes);

  useEffect(() => {
    cutouts.set(holes);
  }, [cutouts, holes]);

  const frame = useFrameCallback((info) => {
    'worklet';
    const p = current.get();
    if (!p) return;
    const t = clock.get() + Math.min(MAX_STEP, (info.timeSincePreviousFrame ?? 16.7) / 1000);
    clock.set(t);
    if (t > p.end) {
      current.set(null);
      clock.set(-1);
    }
  }, false);

  useEffect(() => {
    current.set(plan);
    clock.set(0);
    frame.setActive(plan !== null);
    // `frame` is the same callback for the screen's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  const picture = useDerivedValue(() => {
    const t = clock.get();
    const p = current.get();
    const recorder = Skia.PictureRecorder();
    const c = recorder.beginRecording(Skia.XYWHRect(0, 0, width, height));
    if (p && t >= 0) {
      c.save();
      const hs = cutouts.get();
      for (let h = 0; h < hs.length; h++) {
        const r = hs[h];
        c.clipRRect(
          Skia.RRectXY(Skia.XYWHRect(r.x, r.y, r.width, r.height), r.radius, r.radius),
          ClipOp.Difference,
          true,
        );
      }
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      const stroke = Skia.Paint();
      stroke.setAntiAlias(true);
      stroke.setStyle(PaintStyle.Stroke);
      stroke.setStrokeCap(StrokeCap.Round);
      stroke.setStrokeJoin(StrokeJoin.Round);
      for (let k = 0; k < p.bursts.length; k++) {
        const b = p.bursts[k];
        const rise = b.at - b.lead;
        if (t < rise || t > b.at + b.end) continue;
        if (t < b.at) {
          const u = (t - rise) / b.lead;
          const e1 = easeOutCubic(u);
          const e0 = easeOutCubic(Math.max(0, u - TAIL));
          const path = Skia.PathBuilder.Make();
          const a = streakAt(b, e0);
          path.moveTo(a.x, a.y);
          for (let j = 1; j <= 4; j++) {
            const q = streakAt(b, e0 + ((e1 - e0) * j) / 4);
            path.lineTo(q.x, q.y);
          }
          stroke.setColor(Skia.Color('#FFFFFF'));
          stroke.setAlphaf(0.4 * (u > 0.75 ? (1 - u) / 0.25 : 1));
          stroke.setStrokeWidth(2);
          c.drawPath(path.build(), stroke);
          continue;
        }
        const age = t - b.at;
        for (let i = 0; i < b.vx.length; i++) {
          const look = sparkLook(b, i, age);
          if (look.alpha <= 0.002) continue;
          const s = sparkAt(b, i, age);
          const colour = Skia.Color(FIREWORKS.colours[b.colour[i]]);
          stroke.setColor(colour);
          stroke.setAlphaf(look.alpha * 0.45);
          stroke.setStrokeWidth(look.radius * 1.2);
          c.drawLine(s.x - s.vx * 0.07, s.y - s.vy * 0.07, s.x, s.y, stroke);
          paint.setColor(colour);
          paint.setAlphaf(look.alpha);
          c.drawCircle(s.x, s.y, look.radius, paint);
        }
      }
      c.restore();
    }
    return recorder.finishRecordingAsPicture();
  });

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}
