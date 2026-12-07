import {
  BlendMode,
  Canvas,
  ClipOp,
  PaintStyle,
  Picture,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
} from '@shopify/react-native-skia';
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PanResponder, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BallDot } from '@/components/ball/ball-dot';
import { ThemedText } from '@/components/themed-text';

import { measureView, type DiscSpots } from './carry';
import { Crown } from './crown';
import {
  RACE,
  axisLabelAt,
  headsAt,
  holeAt,
  raceGeometry,
  raceX,
  raceY,
  replayFrame,
  replayLength,
  restFrame,
  scrubFrame,
  startFrame,
  type RaceFrame,
  type RaceGeometry,
  type RaceHeads,
} from './race-plan';
import { RESULTS } from './results-layout';
import type { RaceView, ResultsPlayer } from './results-view';

export interface RaceCardHandle {
  prepare(fresh: boolean): void;
  discs(): Promise<DiscSpots>;
  replayAfter(after: number): void;
  replay(): void;
  stop(): void;
}

interface RaceCardProps {
  race: RaceView;
  players: readonly ResultsPlayer[];
  width: number;
  stageHeight: number;
  carried: SharedValue<boolean>;
  reduceMotion: boolean;
}

const SMALL_CROWN = { width: 18, edge: 3 };

export const RaceCard = forwardRef<RaceCardHandle, RaceCardProps>(function RaceCard(
  { race, players, width, stageHeight, carried, reduceMotion },
  ref,
) {
  const [headingHeight, setHeadingHeight] = useState(34);
  const plot = Math.min(
    RACE.maxPlot,
    Math.max(
      RACE.minPlot,
      stageHeight - RESULTS.headingTop - headingHeight - RACE.top - RACE.bottom - 16,
    ),
  );
  const g = useMemo(() => raceGeometry(width, plot, race), [plot, race, width]);
  const lines = useMemo(() => race.lines.map((l) => l.vsPar), [race]);
  const order = useMemo(
    () => race.lines.map((l) => players.findIndex((p) => p.ball === l.ball)),
    [players, race],
  );

  const frame = useSharedValue<RaceFrame>(restFrame(g));
  const clock = useSharedValue(-1);
  const replaying = useSharedValue(false);
  const chartRef = useRef<HostInstance>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A frame set from JS reaches the UI thread later, so the flyers aim at it, not at a read-back.
  const shownFrame = useRef(restFrame(g));
  const racing = useRef(false);
  const showFrame = useCallback(
    (f: RaceFrame) => {
      racing.current = false;
      shownFrame.current = f;
      frame.set(f);
    },
    [frame],
  );

  useEffect(() => {
    showFrame(restFrame(g));
  }, [g, showFrame]);

  const tick = useFrameCallback((info) => {
    'worklet';
    if (!replaying.get()) return;
    const ms = clock.get() + (info.timeSincePreviousFrame ?? 16.7);
    clock.set(ms);
    frame.set(replayFrame(g, ms));
    if (ms >= replayLength(g.holes)) replaying.set(false);
  }, false);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    replaying.set(false);
    tick.setActive(false);
  };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  const replay = () => {
    stop();
    if (reduceMotion) {
      showFrame(restFrame(g));
      return;
    }
    clock.set(0);
    showFrame(startFrame(g));
    racing.current = true;
    replaying.set(true);
    tick.setActive(true);
  };

  useImperativeHandle(ref, () => ({
    prepare(fresh) {
      stop();
      showFrame(fresh && !reduceMotion ? startFrame(g) : restFrame(g));
    },
    async discs() {
      const box = await measureView(chartRef);
      if (!box) return {};
      const heads = headsAt(g, lines, order, racing.current ? frame.get() : shownFrame.current);
      const spots: DiscSpots = {};
      race.lines.forEach((l, i) => {
        spots[l.ball] = {
          x: box.x + heads.x,
          y: box.y + heads.y[i],
          size: RESULTS.dot.size,
          ring: RESULTS.dot.ring,
          glyph: 12,
        };
      });
      return spots;
    },
    replayAfter(after) {
      stop();
      if (reduceMotion) return;
      timer.current = setTimeout(replay, after);
    },
    replay,
    stop,
  }));

  const pan = useMemo(() => {
    let originX = 0;
    const show = (pageX: number) => showFrame(scrubFrame(g, holeAt(g, pageX - originX)));
    const rest = () => showFrame(restFrame(g));
    // chartRef is read in the handlers, never during render.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !replaying.get(),
      onMoveShouldSetPanResponder: () => !replaying.get(),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const pageX = e.nativeEvent.pageX;
        chartRef.current?.measureInWindow((x) => {
          originX = x;
          show(pageX);
        });
      },
      onPanResponderMove: (e) => show(e.nativeEvent.pageX),
      onPanResponderRelease: (e) => {
        if (holeAt(g, e.nativeEvent.pageX - originX) >= g.holes) rest();
      },
      onPanResponderTerminate: rest,
    });
  }, [g, replaying, showFrame]);

  return (
    <View style={styles.card}>
      <View onLayout={(e) => setHeadingHeight(Math.round(e.nativeEvent.layout.height))}>
        <ThemedText
          variant="stepHeading"
          accessibilityRole="header"
          style={[styles.centre, { marginTop: RESULTS.headingTop }]}
        >
          Against par
        </ThemedText>
      </View>
      <View style={styles.grow} />
      <View
        ref={chartRef}
        accessible
        accessibilityRole="image"
        accessibilityLabel={race.accessibilityLabel}
        style={{ width: g.width, height: g.height }}
        {...pan.panHandlers}
      >
        <RaceChart g={g} race={race} lines={lines} order={order} frame={frame} carried={carried} />
      </View>
      <View style={styles.grow} />
    </View>
  );
});

const RaceChart = memo(function RaceChart({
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
    if (f.mode === 2) {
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
          style={[
            styles.yLabel,
            styles.tabular,
            { width: RACE.gutterLeft - 6, top: raceY(g, row.value) - 8 },
          ]}
        >
          {row.label}
        </ThemedText>
      ))}
      {holes.map((q) => (
        <AxisLabel key={q} q={q} g={g} frame={frame} top={axisTop} />
      ))}
      {race.lines.map((l, i) => (
        <RaceTotal key={`t${l.ball}`} index={i} heads={heads} frame={frame} label={String(l.totals[hole] ?? 0)} />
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

function AxisLabel({
  q,
  g,
  frame,
  top,
}: {
  q: number;
  g: RaceGeometry;
  frame: SharedValue<RaceFrame>;
  top: number;
}) {
  const box = 30;
  const regular = useAnimatedStyle(() => {
    const a = axisLabelAt(g, frame.get(), q);
    return {
      opacity: a.shown && !a.current ? 1 : 0,
      transform: [{ translateX: a.x - box / 2 }],
    };
  });
  const bold = useAnimatedStyle(() => {
    const a = axisLabelAt(g, frame.get(), q);
    return {
      opacity: a.shown && a.current ? 1 : 0,
      transform: [{ translateX: a.x - box / 2 }],
    };
  });
  return (
    <>
      <Animated.View style={[styles.xLabel, { top, width: box }, regular]}>
        <ThemedText variant="chartAxis" color={RESULTS.race.axis} style={styles.centre}>
          {String(q)}
        </ThemedText>
      </Animated.View>
      <Animated.View style={[styles.xLabel, { top, width: box }, bold]}>
        <ThemedText variant="chartAxisBold" style={styles.centre}>
          {String(q)}
        </ThemedText>
      </Animated.View>
    </>
  );
}

function RaceTotal({
  index,
  heads,
  frame,
  label,
}: {
  index: number;
  heads: SharedValue<RaceHeads>;
  frame: SharedValue<RaceFrame>;
  label: string;
}) {
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    return {
      opacity: frame.get().played >= 0.5 ? 1 : 0,
      transform: [
        { translateX: h.x + RACE.headRadius + RACE.totalGap },
        { translateY: h.y[index] - 8 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.total, style]}>
      <ThemedText variant="chartValue" style={styles.tabular}>
        {label}
      </ThemedText>
    </Animated.View>
  );
}

function RaceHead({
  index,
  heads,
  carried,
  children,
}: {
  index: number;
  heads: SharedValue<RaceHeads>;
  carried: SharedValue<boolean>;
  children: React.ReactNode;
}) {
  const half = RESULTS.dot.size / 2;
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    return {
      opacity: carried.get() ? 0 : 1,
      transform: [{ translateX: h.x - half }, { translateY: h.y[index] - half }],
    };
  });
  return <Animated.View style={[styles.head, style]}>{children}</Animated.View>;
}

function RaceCrown({
  heads,
  frame,
}: {
  heads: SharedValue<RaceHeads>;
  frame: SharedValue<RaceFrame>;
}) {
  const height = Math.round((SMALL_CROWN.width * 28) / 36);
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    // No leader at the tee: the crown comes once the first hole is played.
    return {
      opacity: frame.get().played >= 0.999 ? 1 : 0,
      transform: [
        { translateX: h.x - SMALL_CROWN.width / 2 },
        { translateY: h.crownY - height / 2 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.head, style]}>
      <Crown width={SMALL_CROWN.width} edge={SMALL_CROWN.edge} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  grow: {
    flexGrow: 1,
    minHeight: RESULTS.minGrow,
  },
  centre: {
    textAlign: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  yLabel: {
    position: 'absolute',
    left: 0,
    textAlign: 'right',
  },
  xLabel: {
    position: 'absolute',
    left: 0,
  },
  total: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  head: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
