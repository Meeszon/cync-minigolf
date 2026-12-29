import {
  BlendMode,
  ClipOp,
  PaintStyle,
  Picture,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
} from '@shopify/react-native-skia';
import { memo, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAnimatedReaction, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BallDot } from '@/components/ball/ball-dot';
import { Canvas } from '@/components/skia-canvas';
import { ThemedText } from '@/components/themed-text';

import { RESULTS } from '../results-layout';
import { AxisLabel, RaceCrown, RaceHead, RaceTotal } from './race-marks';
import { RACE, headsAt, raceX, raceY, type RaceFrame, type RaceGeometry } from './race-plan';
import type { RaceView } from './race-view';

export const RaceChart = memo(function RaceChart({
  g,
  race,
  lines,
  order,
  frame,
  carried,
}: {
  g: RaceGeometry;
  race: RaceView;
  lines: number[][];
  order: number[];
  frame: SharedValue<RaceFrame>;
  carried: SharedValue<boolean>;
}) {
  const fills = useMemo(() => race.lines.map((l) => l.fill), [race]);
  const heads = useDerivedValue(() => headsAt(g, lines, order, frame.get()));
  const [hole, setHole] = useState(g.holes);
  useAnimatedReaction(
    () => heads.get().hole,
    (now, before) => {
      if (now !== before) scheduleOnRN(setHole, now);
    },
  );

  const { race: C } = RESULTS;
  const picture = useDerivedValue(() => {
    const f = frame.get();
    const recorder = Skia.PictureRecorder();
    const c = recorder.beginRecording(Skia.XYWHRect(0, 0, g.width, g.height));
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    paint.setStrokeWidth(1);
    const right = g.x1 + RACE.headRadius + 2;
    for (let v = g.lo; v <= g.hi; v += race.step) {
      const y = raceY(g, v);
      paint.setColor(Skia.Color(v === 0 ? C.par : C.grid));
      c.drawLine(RACE.gutterLeft, y, right, y, paint);
    }
    const x = raceX(g, f, f.played);
    c.saveLayer();
    c.save();
    c.clipRect(
      Skia.XYWHRect(RACE.gutterLeft + 1, 0, Math.max(0, x - RACE.gutterLeft - 1), g.height),
      ClipOp.Intersect,
      true,
    );
    paint.setStrokeWidth(C.line);
    for (let i = 0; i < lines.length; i++) {
      const path = Skia.PathBuilder.Make();
      for (let p = 0; p <= g.holes; p++) {
        const px = raceX(g, f, p);
        const py = raceY(g, lines[i][p]);
        if (p === 0) path.moveTo(px, py);
        else path.lineTo(px, py);
      }
      paint.setColor(Skia.Color(fills[i]));
      c.drawPath(path.build(), paint);
    }
    c.restore();
    const mask = Skia.Paint();
    mask.setBlendMode(BlendMode.DstIn);
    mask.setShader(
      Skia.Shader.MakeLinearGradient(
        { x: RACE.gutterLeft, y: 0 },
        { x: RACE.gutterLeft + RACE.fade, y: 0 },
        [Skia.Color('rgba(255,255,255,0)'), Skia.Color('#FFFFFF')],
        null,
        TileMode.Clamp,
      ),
    );
    c.drawRect(Skia.XYWHRect(0, 0, RACE.gutterLeft + RACE.fade, g.height), mask);
    c.restore();
    if (f.mode === 'scrubbing') {
      paint.setStrokeWidth(1);
      paint.setColor(Skia.Color(C.hair));
      c.drawLine(x, RACE.top - 6, x, RACE.top + g.plot, paint);
    }
    return recorder.finishRecordingAsPicture();
  });

  const holes = useMemo(() => Array.from({ length: g.holes }, (_, i) => i + 1), [g.holes]);
  const axisTop = RACE.top + g.plot + RACE.headRadius + 16 - 12;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={picture} />
      </Canvas>
      {race.grid.map((row) => (
        <ThemedText
          key={row.value}
          variant="chartAxis"
          color={C.axis}
          numberOfLines={1}
          allowFontScaling={false}
          style={[
            styles.yLabel,
            styles.tabular,
            { width: RACE.gutterLeft + RACE.labelSpill, top: raceY(g, row.value) - 8 },
          ]}
        >
          {row.label}
        </ThemedText>
      ))}
      {holes.map((q) => (
        <AxisLabel key={q} q={q} g={g} frame={frame} top={axisTop} />
      ))}
      {race.lines.map((l, i) => (
        <RaceTotal
          key={`t${l.ball}`}
          index={i}
          heads={heads}
          frame={frame}
          label={String(l.totals[hole] ?? 0)}
        />
      ))}
      {race.lines.map((l, i) => (
        <RaceHead key={l.ball} index={i} heads={heads} carried={carried}>
          <BallDot color={l.fill} initial={l.initial} size={RESULTS.dot.size} ring />
        </RaceHead>
      ))}
      <RaceCrown heads={heads} frame={frame} />
    </View>
  );
});

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  yLabel: {
    position: 'absolute',
    left: -6 - RACE.labelSpill,
    textAlign: 'right',
  },
});
