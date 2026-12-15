import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PanResponder, StyleSheet, View, type HostInstance } from 'react-native';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { ThemedText } from '@/components/themed-text';
import type { ResultsPlayer } from '@/domain';

import { RESULTS } from '../results-layout';
import { dotSpot, measureView, type DiscSpots } from '../steps/carry';
import { RaceChart } from './race-chart';
import {
  RACE,
  headsAt,
  holeAt,
  raceGeometry,
  replayFrame,
  replayLength,
  restFrame,
  scrubFrame,
  startFrame,
  type RaceFrame,
} from './race-plan';
import type { RaceView } from './race-view';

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

export const RaceCard = forwardRef<RaceCardHandle, RaceCardProps>(function RaceCard(
  { race, players, width, stageHeight, carried, reduceMotion },
  ref,
) {
  const copy = useCopy();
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
        spots[l.ball] = dotSpot(box.x + heads.x, box.y + heads.y[i]);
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
          {copy.results.steps[1]}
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
});
