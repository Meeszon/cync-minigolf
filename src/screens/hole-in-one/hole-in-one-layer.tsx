import { BlurMask, Canvas, Circle, Group, Oval, Rect } from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, PixelRatio, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import {
  Ball,
  copyPose,
  glyphPrint,
  restingPose,
  type BallArt,
  type BallPose,
} from '@/components/ball';
import { clamp01 } from '@/components/ball/easing';
import { HOLE_IN_ONE } from '@/components/ball/hole-in-one';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { DIAL_PITCH, DIAL_PRINT_SCALE, type BallDialHandle } from '@/components/dial/ball-dial';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { Coupon } from './coupon';
import { HIO_COPY } from './hole-in-one-view';
import {
  ballAt,
  buttonAt,
  couponAt,
  cupCentreY,
  dimAt,
  letterAt,
  lineAt,
  momentTimes,
  ringAt,
  sheenAt,
  subAt,
  type MomentKind,
  type MomentLayout,
} from './moment-plan';
import type { MomentStep, PlayingMoment } from './use-hole-in-one';

/** The camera's tilt: the hole is an ellipse half as tall as it is wide. */
const SQUASH = 0.5;
/** A frame longer than this (a hitch) moves the clock on by no more. */
const MAX_STEP = 0.05;
/** The lent ball comes back on the dial over this long, if it is still in view (seconds). */
const GIVE_BACK = 0.3;
const LETTERS = Array.from(HIO_COPY.title);

// The events the clock fires, once each.
const FIRED_COUPON = 1;
const FIRED_WAIT = 2;
const FIRED_PASS = 4;
const FIRED_DROP = 8;

interface HoleInOneLayerProps {
  moment: PlayingMoment | null;
  /** The dial lends the ball once it is still, and has it back at the end. */
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  layout: MomentLayout;
  /** The round is over: the ball is not given back on the tee (Results comes next). */
  roundOver: boolean;
  onStep: (id: number, step: MomentStep | 'started' | 'ended') => void;
}

/**
 * Hole in one: the moment over the whole round screen (docs/screens/hole-in-one.md). It takes the
 * live ball over from the dial where it stands, opens the hole under it and drops it in; for the
 * round's first one it dims the screen and raises the free-drink coupon out of the hole, for any
 * other it bounces "Hole in one!" up in the player's colour. One clock on the UI thread drives
 * every part (moment-plan.ts says where each is at time t); React renders only as it starts, and
 * at each step it reports.
 */
export const HoleInOneLayer = memo(function HoleInOneLayer({
  moment,
  dial,
  art,
  layout,
  roundOver,
  onStep,
}: HoleInOneLayerProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  // The moment on the clock: its id, kind and Reduce Motion, fixed as it starts.
  const [run, setRun] = useState<{
    id: number;
    kind: MomentKind;
    reduced: boolean;
    source: SharedValue<BallPose> | null;
  } | null>(null);
  const [tappable, setTappable] = useState(false);
  // Touches stop at the layer from the start until the turn passes (the coupon's buttons take
  // them once it has landed).
  const [passed, setPassed] = useState(false);
  const tapped = useRef(false);

  const clock = useSharedValue(-1);
  // The clock runs from the first frame until the moment is over (no frame after, even before
  // the JS side has switched the callback off).
  const running = useSharedValue(false);
  const backAt = useSharedValue(-1);
  const fired = useSharedValue(0);
  const handed = useSharedValue(false);
  const endAt = useSharedValue(Infinity);
  const start = useSharedValue({ x: 0, y: 0 });
  const keepHidden = useSharedValue(roundOver);
  useEffect(() => keepHidden.set(roundOver), [keepHidden, roundOver]);
  const pose = useSharedValue<BallPose>(
    restingPose(-1000, -1000, layout.radius * 2, { restPitch: DIAL_PITCH, shadow: 0 }),
  );

  const frameRef = useRef<ReturnType<typeof useFrameCallback> | null>(null);
  const report = useCallback(
    (id: number, step: MomentStep | 'ended') => {
      if (step === 'wait') setTappable(true);
      if (step === 'passed') setPassed(true);
      if (step === 'ended') {
        frameRef.current?.setActive(false);
        setRun(null);
        setTappable(false);
      }
      onStep(id, step);
    },
    [onStep],
  );

  // A new moment: ask the dial for its ball, and start once it is still.
  const momentId = moment?.id ?? null;
  const seat = moment?.content.seat ?? 0;
  const kind = moment?.kind ?? 'later';
  const announcement = moment?.content.announcement ?? '';
  useEffect(() => {
    if (momentId === null) return;
    let cancelled = false;
    const begin = (source: SharedValue<BallPose> | null) => {
      if (cancelled) return;
      tapped.current = false;
      setTappable(false);
      setPassed(false);
      setRun({ id: momentId, kind, reduced: reduceMotion, source });
      onStep(momentId, 'started');
      AccessibilityInfo.announceForAccessibility(announcement);
    };
    const handle = dial.current;
    if (handle) handle.lend(seat, begin);
    else begin(null);
    return () => {
      cancelled = true;
    };
    // Reduce Motion is read as the moment starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [momentId]);

  const times = useMemo(
    () => momentTimes(run?.kind ?? 'later', run?.reduced ?? false),
    [run?.kind, run?.reduced],
  );
  const runKind = run?.kind ?? 'later';
  const reduced = run?.reduced ?? false;
  const source = run?.source ?? null;
  const runId = run?.id ?? -1;

  // No dial to lend the ball (it never happens on the round screen): it rests on the tee.
  const fallback = useMemo(
    () =>
      restingPose(layout.ballX, layout.ballY, layout.radius * 2, {
        restPitch: DIAL_PITCH,
        shadow: 0,
      }),
    [layout],
  );

  const frame = useFrameCallback((info) => {
    'worklet';
    if (runId < 0 || !running.get()) return;
    const p = pose.get();
    let t = clock.get();
    if (t < 0) {
      // The first frame: the ball exactly where the dial has it.
      t = 0;
      copyPose(source ? source.get() : fallback, p);
      start.set({ x: p.x, y: p.y });
    } else {
      t += Math.min(MAX_STEP, (info.timeSincePreviousFrame ?? 16.7) / 1000);
      if (!handed.get()) {
        // From the second frame this canvas draws it: the dial hides its own, with its shadow.
        handed.set(true);
        if (source) {
          source.get().opacity = 0;
          source.modify();
        }
      }
    }
    clock.set(t);

    const b = ballAt(runKind, reduced, t);
    p.hole = b.hole;
    p.sink = b.sink;
    p.turnX = 1;
    p.turnY = 0;
    p.turnZ = 0;
    p.turnAngle = b.look;
    p.opacity = b.opacity;
    pose.modify();

    const back = backAt.get();
    const done = fired.get();
    let now = done;
    if (runKind === 'coupon') {
      if (!(done & FIRED_COUPON) && t >= times.couponAt) {
        now |= FIRED_COUPON;
        scheduleOnRN(report, runId, 'coupon');
      }
      if (!(done & FIRED_WAIT) && t >= times.waitAt) {
        now |= FIRED_WAIT;
        scheduleOnRN(report, runId, 'wait');
      }
      if (!(done & FIRED_DROP) && back >= 0 && t >= back + times.dropAfterBack) {
        now |= FIRED_DROP;
        scheduleOnRN(report, runId, 'dropped');
      }
    }
    const passAt =
      runKind === 'later' ? times.passAt : back >= 0 ? back + times.passAfterBack : Infinity;
    if (!(done & FIRED_PASS) && t >= passAt) {
      now |= FIRED_PASS;
      endAt.set(passAt + times.endAfterPass);
      scheduleOnRN(report, runId, 'passed');
    }
    if (now !== done) fired.set(now);

    const end = endAt.get();
    if (t >= end) {
      // Give the ball back: by now it has rolled out of sight. Should it still be on the tee (it
      // has the next turn too), it fades back in rather than popping up.
      let shown = 1;
      if (source) {
        const s = source.get();
        const st = start.get();
        // Still on the tee: within a putt's nudge of where it was (a new hole tumbles it there).
        const inPlace = Math.hypot(s.x - st.x, s.y - st.y) < s.size * 0.1;
        if (keepHidden.get()) shown = 0;
        else if (inPlace) shown = clamp01((t - end) / (reduced ? 0.2 : GIVE_BACK));
        s.opacity = shown;
        source.modify();
      }
      if (shown >= 1 || keepHidden.get() || !source) {
        endAt.set(Infinity);
        running.set(false);
        scheduleOnRN(report, runId, 'ended');
      }
    }
  }, false);
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  // Start the clock for a new run.
  useEffect(() => {
    if (runId < 0) return;
    scheduleOnUI(() => {
      'worklet';
      clock.set(-1);
      backAt.set(-1);
      fired.set(0);
      handed.set(false);
      endAt.set(Infinity);
      running.set(true);
    });
    frame.setActive(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const onBack = useCallback(() => {
    if (!run || tapped.current) return;
    tapped.current = true;
    setTappable(false);
    scheduleOnUI(() => {
      'worklet';
      if (backAt.get() < 0) backAt.set(clock.get());
    });
    onStep(run.id, 'back');
  }, [backAt, clock, onStep, run]);

  // ------------------------------------------------------------------------------------------
  // What the clock draws.

  const cupY = cupCentreY(layout);
  // Every derived value below reads `clock` (and `backAt`) itself: Reanimated subscribes a derived
  // value only to the shared values in its own closure, not to those a helper it calls reads. (A
  // helper reading the clock left the shadow, the dim and the ripples stuck at their first frame.)
  const dimOpacity = useDerivedValue(() => {
    const c = clock.get();
    const b = backAt.get();
    return runId < 0 ? 0 : dimAt(runKind, reduced, Math.max(0, c), sinceBack(c, b));
  });
  // The ball's shadow: the dial's, fading as the hole shows and the ball sinks, gone with the ball.
  const shadowOpacity = useDerivedValue(() => {
    const c = clock.get();
    if (runId < 0 || !handed.get()) return 0;
    const ball = ballAt(runKind, reduced, Math.max(0, c));
    return ball.shadow * ball.opacity;
  });
  const k = (layout.radius * 2) / theme.round.ball;
  const shadowX = useDerivedValue(() => pose.get().x + theme.round.shadowX * k);
  const shadowY = useDerivedValue(() => pose.get().y + theme.round.shadowY * k);
  const ring0 = useDerivedValue(() =>
    ringAt(0, runKind, reduced, Math.max(0, clock.get()), layout),
  );
  const ring1 = useDerivedValue(() =>
    ringAt(1, runKind, reduced, Math.max(0, clock.get()), layout),
  );
  const ring0Rect = useDerivedValue(() => ovalRect(ring0.get(), layout.ballX, cupY));
  const ring1Rect = useDerivedValue(() => ovalRect(ring1.get(), layout.ballX, cupY));
  const ring0Width = useDerivedValue(() => ring0.get().width);
  const ring1Width = useDerivedValue(() => ring1.get().width);
  const ring0Opacity = useDerivedValue(() => ring0.get().opacity);
  const ring1Opacity = useDerivedValue(() => ring1.get().opacity);

  const content = moment?.content;
  const print = useMemo(() => glyphPrint(theme.venue, '1'), [theme.venue]);
  const coupon = run !== null && runKind === 'coupon';
  const layoutTop = insets.top;
  const hl = theme.holeInOne;
  const titleTop = coupon
    ? layoutTop + hl.titleTop + hl.titleMargin
    : layout.ballY - hl.laterTitleAbove + hl.titleMargin;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={run !== null && !passed ? 'auto' : 'none'}
      accessibilityViewIsModal={coupon}
      importantForAccessibility={run ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!run}
    >
      <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb" pointerEvents="none">
        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          color={theme.holeInOneColors.dim}
          opacity={dimOpacity}
        />
        {art && content ? (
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
              color={content.print}
              pose={pose}
              printScale={DIAL_PRINT_SCALE}
              print={print}
            />
            <Oval
              rect={ring0Rect}
              style="stroke"
              strokeWidth={ring0Width}
              color={content.fill}
              opacity={ring0Opacity}
            />
            <Oval
              rect={ring1Rect}
              style="stroke"
              strokeWidth={ring1Width}
              color={content.fill}
              opacity={ring1Opacity}
            />
          </Group>
        ) : null}
      </Canvas>

      {coupon && content ? (
        <CouponRise
          clock={clock}
          backAt={backAt}
          reduced={reduced}
          layout={layout}
          cupY={cupY}
          width={width}
          height={height}
          print={content.print}
          waitAt={times.waitAt}
        />
      ) : null}

      {run && content ? (
        <Title
          clock={clock}
          backAt={backAt}
          kind={runKind}
          reduced={reduced}
          layout={layout}
          top={titleTop}
          // Never the player's colour (phone check, 6 Dec): white over the coupon's dim, the
          // venue's text colour for a later one.
          color={runKind === 'coupon' ? theme.holeInOneColors.onDim : theme.colors.text}
          aceLine={runKind === 'later' ? content.aceLine : null}
        />
      ) : null}

      {coupon ? (
        <CouponActions
          clock={clock}
          backAt={backAt}
          reduced={reduced}
          waitAt={times.waitAt}
          subTop={layoutTop + hl.subTop}
          bottom={insets.bottom}
          tappable={tappable}
          onBack={onBack}
        />
      ) : null}
    </View>
  );
});

function ovalRect(r: { rx: number; ry: number }, cx: number, cy: number) {
  'worklet';
  return { x: cx - r.rx, y: cy - r.ry, width: 2 * r.rx, height: 2 * r.ry };
}

interface ClockProps {
  clock: SharedValue<number>;
  backAt: SharedValue<number>;
  reduced: boolean;
}

/** Seconds since a button was tapped (`back` is the clock then, or negative), or -1. */
function sinceBack(clock: number, back: number): number {
  'worklet';
  return back < 0 ? -1 : Math.max(0, clock - back);
}

/**
 * The coupon rising out of the hole: until the hole has shut under it, only what is above the
 * hole's middle, or inside the hole, shows; then all of it. A tap drops it into the Order tab.
 *
 * Clipped by plain views, not a MaskedView: `@react-native-masked-view/masked-view` is a legacy
 * (Paper) component that runs through the New Architecture's interop layer (DECISIONS: Hole in one
 * after the first phone check). Two copies of
 * the ticket on one clock: one in a box that ends at the hole's middle (it grows to the whole
 * screen once the hole has shut), one in the lower half of the hole (a circle clip squashed to the
 * hole's ellipse, its content unsquashed), hidden once the hole has shut. The two regions meet on
 * one pixel row and never overlap, so nothing is drawn twice.
 */
const CouponRise = memo(function CouponRise({
  clock,
  backAt,
  reduced,
  layout,
  cupY,
  width,
  height,
  print,
  waitAt,
}: ClockProps & {
  layout: MomentLayout;
  cupY: number;
  width: number;
  height: number;
  print: string;
  waitAt: number;
}) {
  const theme = useTheme();
  const c = theme.holeInOne.coupon;
  const frame = useDerivedValue(() => {
    const c = clock.get();
    return couponAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), layout);
  });
  // Each copy has its own style (one animated style per view).
  const ticket = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.x - c.width / 2 },
        { translateY: f.y - c.height / 2 },
        { scale: f.scale },
      ],
    };
  });
  const ticketInHole = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.x - c.width / 2 },
        { translateY: f.y - c.height / 2 },
        { scale: f.scale },
      ],
    };
  });
  // The line both clips meet on, on the pixel grid so they leave no seam.
  const line = PixelRatio.roundToNearestPixel(cupY);
  const upper = useAnimatedStyle(() => ({ height: frame.get().clipped ? line : height }));
  const inHole = useAnimatedStyle(() => ({ opacity: frame.get().clipped ? 1 : 0 }));
  const sheen = useAnimatedStyle(() => {
    const s = sheenAt(reduced, Math.max(0, clock.get()), waitAt);
    return { opacity: s.opacity, transform: [{ skewX: c.sheenSkew }, { translateX: s.x }] };
  });
  const rx = HOLE_IN_ONE.radius * layout.radius;
  // The hole's square before it is squashed, from the lower box's top.
  const holeLeft = layout.ballX - rx;
  const holeTop = cupY - rx;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.clip, { top: 0, left: 0, width }, upper]}>
        <Animated.View style={[styles.ticket, ticket]}>
          <Coupon print={print} sheenStyle={sheen} />
        </Animated.View>
      </Animated.View>
      <Animated.View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.clip,
          { top: line, left: 0, width, height: Math.max(0, height - line) },
          inHole,
        ]}
      >
        <View
          style={[
            styles.clip,
            {
              left: holeLeft,
              top: holeTop - line,
              width: 2 * rx,
              height: 2 * rx,
              borderRadius: rx,
              transform: [{ scaleY: SQUASH }],
            },
          ]}
        >
          <View
            style={[
              styles.unsquash,
              { width: 2 * rx, height: 2 * rx, transform: [{ scaleY: 1 / SQUASH }] },
            ]}
          >
            <Animated.View
              style={[styles.ticket, { left: -holeLeft, top: -holeTop }, ticketInHole]}
            >
              <Coupon print={print} sheenStyle={NO_SHEEN} />
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
});

/** The copy in the hole is gone before the sheen runs. */
const NO_SHEEN = { opacity: 0 };

/**
 * "Hole in one!", one letter at a time (each its own view, so each can bounce): white over the
 * coupon, the venue's text colour for a later one, with "Alex aced hole 7" under.
 */
const Title = memo(function Title({
  clock,
  backAt,
  reduced,
  kind,
  layout,
  top,
  color,
  aceLine,
}: ClockProps & {
  kind: MomentKind;
  layout: MomentLayout;
  top: number;
  color: string;
  aceLine: string | null;
}) {
  const theme = useTheme();
  const line = useAnimatedStyle(() => {
    const c = clock.get();
    const l = lineAt(kind, reduced, Math.max(0, c), sinceBack(c, backAt.get()));
    return { opacity: l.opacity, transform: [{ translateY: l.y }] };
  });
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="header"
      accessibilityLabel={aceLine ? `${HIO_COPY.title} ${aceLine}` : HIO_COPY.title}
      style={[styles.title, { top }]}
    >
      <View style={styles.letters}>
        {LETTERS.map((ch, i) => (
          <Letter
            key={i}
            index={i}
            ch={ch}
            clock={clock}
            backAt={backAt}
            reduced={reduced}
            kind={kind}
            layout={layout}
            color={color}
          />
        ))}
      </View>
      {aceLine ? (
        <Animated.View style={[{ marginTop: theme.holeInOne.lineGap }, line]}>
          <ThemedText variant="aceLine" color={theme.colors.textSecondary} numberOfLines={1}>
            {aceLine}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
});

const Letter = memo(function Letter({
  index,
  ch,
  clock,
  backAt,
  reduced,
  kind,
  layout,
  color,
}: ClockProps & {
  index: number;
  ch: string;
  kind: MomentKind;
  layout: MomentLayout;
  color: string;
}) {
  const anim = useAnimatedStyle(() => {
    const c = clock.get();
    const l = letterAt(kind, reduced, index, Math.max(0, c), sinceBack(c, backAt.get()), layout);
    return {
      opacity: l.opacity,
      transform: [{ translateY: l.y }, { scale: l.scale }, { rotate: `${l.rotate}deg` }],
    };
  });
  return (
    <Animated.View style={anim}>
      <ThemedText variant="momentTitle" color={color}>
        {ch}
      </ThemedText>
    </Animated.View>
  );
});

/** The line under the coupon, and its two buttons; either drops the coupon into Order. */
const CouponActions = memo(function CouponActions({
  clock,
  backAt,
  reduced,
  waitAt,
  subTop,
  bottom,
  tappable,
  onBack,
}: ClockProps & {
  waitAt: number;
  subTop: number;
  bottom: number;
  tappable: boolean;
  onBack: () => void;
}) {
  const theme = useTheme();
  const hl = theme.holeInOne;
  const sub = useAnimatedStyle(() => {
    const c = clock.get();
    const s = subAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: s.opacity, transform: [{ translateY: s.y }] };
  });
  const primary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = hl.primaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const secondary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = hl.secondaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const inset = theme.layout.screenInset;
  const secondaryBottom = bottom + hl.secondaryBottom;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.sub, { top: subTop, left: hl.subInset, right: hl.subInset }, sub]}
      >
        <ThemedText
          variant="momentLine"
          color={theme.holeInOneColors.onDimSoft}
          style={styles.centre}
        >
          {HIO_COPY.sub}
        </ThemedText>
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[
          styles.button,
          {
            left: inset,
            right: inset,
            bottom: secondaryBottom + hl.secondaryHeight + hl.buttonGap,
          },
          primary,
        ]}
      >
        {/* OPEN: Order your drink opens Order (M2); until then it keeps playing. */}
        <PrimaryButton label={HIO_COPY.order} onPress={onBack} height={hl.buttonHeight} />
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[styles.button, { left: inset, right: inset, bottom: secondaryBottom }, secondary]}
      >
        <TextButton label={HIO_COPY.keepPlaying} onPress={onBack} height={hl.secondaryHeight} />
      </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    overflow: 'hidden',
  },
  unsquash: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  ticket: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  title: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  letters: {
    flexDirection: 'row',
  },
  sub: {
    position: 'absolute',
  },
  centre: {
    textAlign: 'center',
  },
  button: {
    position: 'absolute',
  },
});
