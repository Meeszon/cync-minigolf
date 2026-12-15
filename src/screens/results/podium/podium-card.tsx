import { createRef, forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useCopy } from '@/copy';
import { bezier, useSharedValues } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import type { FireworkHole } from '../fireworks/fireworks';
import { RESULTS } from '../results-layout';
import { measureDisc, measureView, type DiscSpots } from '../steps/carry';
import { PodiumColumn } from './podium-column';
import { PodiumRest } from './podium-rest';
import type { PodiumColumn as PodiumColumnView, PodiumView } from './podium-view';
import { useRevealHaptics } from './use-reveal-haptics';
import { useRise } from './use-rise';

export interface PodiumCardHandle {
  reveal(): number;
  show(): void;
  /** The reveal goes on without its haptics. */
  quiet(): void;
  discs(): Promise<DiscSpots>;
  crown(): Promise<{ x: number; y: number } | null>;
  holes(): Promise<FireworkHole[]>;
}

interface PodiumCardProps {
  view: PodiumView;
  headline: string;
  carried: SharedValue<boolean>;
  reduceMotion: boolean;
  onReplay: () => void;
}

function seqOf(column: PodiumColumnView, columns: number): number {
  const place = Math.min(column.player.place, 3);
  return columns === 2 ? (place === 1 ? 1 : 0) : 3 - place;
}

export const PodiumCard = forwardRef<PodiumCardHandle, PodiumCardProps>(function PodiumCard(
  { view, headline, carried, reduceMotion, onReplay },
  ref,
) {
  const copy = useCopy();
  const theme = useTheme();
  const { podium: P } = RESULTS;
  // The screen arrives with the reveal, so the podium is first drawn where the reveal starts.
  const before = reduceMotion ? 1 : 0;
  const blocks = useSharedValues([before, before, before]);
  const faces = useSharedValues([before, before, before]);
  const crownIn = useSharedValue(before);
  const head = useSharedValue(before);
  const shine = useSharedValue(0);

  const [faceRefs] = useState(() => [0, 1, 2].map(() => createRef<HostInstance>()));
  const [blockRefs] = useState(() => [0, 1, 2].map(() => createRef<HostInstance>()));
  const revealHaptics = useRevealHaptics();
  const crownRef = useRef<HostInstance>(null);
  const baseRef = useRef<HostInstance>(null);
  const restRef = useRef<HostInstance>(null);
  const restDots = useRef(new Map<string, HostInstance | null>());

  useImperativeHandle(ref, () => ({
    reveal() {
      const { soft: placeLanded, success: crowned } = revealHaptics.start();
      [...blocks, ...faces, crownIn, head, shine].forEach((v) => cancelAnimation(v));
      shine.set(0);
      if (reduceMotion) {
        [...blocks, ...faces, crownIn, head].forEach((v) => v.set(1));
        crowned();
        return 0;
      }
      const out = bezier(theme.motion.easing.out);
      const grow = bezier(P.grow);
      let end = 0;
      view.columns.forEach((column, i) => {
        const tb = P.start + seqOf(column, view.columns.length) * P.step;
        const tf = tb + P.faceAfter;
        blocks[i].set(0);
        // The places below first land softly; the winner's moment is the crown.
        const soft = !column.winner;
        blocks[i].set(
          withDelay(
            tb,
            withTiming(1, { duration: P.blockGrow, easing: grow }, (done) => {
              if (done && soft) scheduleOnRN(placeLanded);
            }),
          ),
        );
        faces[i].set(0);
        faces[i].set(withDelay(tf, withTiming(1, { duration: P.faceIn, easing: out })));
        if (column.winner) end = Math.max(end, tf + P.crownAfter + P.crownIn);
      });
      crownIn.set(0);
      crownIn.set(
        withDelay(
          end - P.crownIn,
          withTiming(1, { duration: P.crownIn, easing: out }, (done) => {
            if (done) scheduleOnRN(crowned);
          }),
        ),
      );
      head.set(0);
      head.set(withDelay(end, withTiming(1, { duration: P.headIn, easing: out })));
      shine.set(
        withDelay(
          end + P.shineAfter,
          withTiming(1, { duration: P.shine, easing: bezier(P.shineCurve) }),
        ),
      );
      return end + P.fireworksAfter;
    },
    show() {
      [...blocks, ...faces, crownIn, head, shine].forEach((v) => cancelAnimation(v));
      [...blocks, ...faces, crownIn, head].forEach((v) => v.set(1));
      shine.set(0);
    },
    quiet: revealHaptics.stop,
    async discs() {
      const spots: DiscSpots = {};
      await Promise.all([
        ...view.columns.map(async (c, i) => {
          const spot = await measureDisc(
            faceRefs[i],
            c.ring,
            theme.text.podiumInitial.fontSize ?? 24,
          );
          if (spot) spots[c.player.ball] = spot;
        }),
        ...view.rest.map(async (p) => {
          const spot = await measureDisc(
            { current: restDots.current.get(p.ball) ?? null },
            RESULTS.dot.ring,
            theme.text.initial.fontSize ?? 12,
          );
          if (spot) spots[p.ball] = spot;
        }),
      ]);
      return spots;
    },
    async crown() {
      const box = await measureView(crownRef);
      return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
    async holes() {
      const boxes = await Promise.all([
        ...view.columns.map((_, i) => measureView(blockRefs[i])),
        measureView(baseRef),
        measureView(restRef),
      ]);
      return boxes.flatMap((b, i) => {
        if (!b) return [];
        const radius =
          i < view.columns.length
            ? P.blockRadius
            : i === view.columns.length
              ? P.baseRadius
              : P.listRadius;
        return [{ x: b.x, y: b.y, width: b.width, height: b.height, radius }];
      });
    },
  }));

  const headStyle = useRise(head, P.rise);
  const crownStyle = useAnimatedStyle(() => ({
    opacity: crownIn.get(),
    transform: [{ translateY: (1 - crownIn.get()) * -P.crownDrop }],
  }));
  // Tied winners share the crown's look; one is measured for the fireworks.
  const crownedColumn = view.columns.findIndex((c) => c.winner);

  return (
    <View style={styles.card}>
      <Animated.View style={headStyle}>
        <ThemedText
          variant="stepHeading"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[styles.centre, { marginTop: RESULTS.headingTop }]}
        >
          {headline}
        </ThemedText>
      </Animated.View>
      <View style={styles.grow} />
      <View>
        <View style={[styles.row, { gap: P.gap }]} accessibilityLabel={copy.results.podium.label}>
          {view.columns.map((column, i) => (
            <PodiumColumn
              key={column.player.ball}
              column={column}
              crownWidth={view.crownWidth}
              crownRef={i === crownedColumn ? crownRef : undefined}
              crownStyle={crownStyle}
              shine={shine}
              block={blocks[i]}
              face={faces[i]}
              faceRef={faceRefs[i]}
              blockRef={blockRefs[i]}
              carried={carried}
            />
          ))}
        </View>
        <View
          ref={baseRef}
          style={[
            styles.base,
            {
              height: P.baseHeight,
              marginHorizontal: -P.baseOut,
              borderRadius: P.baseRadius,
              boxShadow: P.baseShadow,
            },
          ]}
        />
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={copy.results.podium.replay}
          onPress={onReplay}
        />
      </View>
      {view.rest.length > 0 ? (
        <PodiumRest
          rest={view.rest}
          rowHeight={view.rowHeight}
          carried={carried}
          listRef={restRef}
          onDot={(ball, v) => void restDots.current.set(ball, v)}
        />
      ) : null}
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
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  base: {
    backgroundColor: 'rgba(0,0,0,0.24)',
  },
});
