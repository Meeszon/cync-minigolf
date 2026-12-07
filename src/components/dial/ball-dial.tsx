import { BlurMask, Canvas, Circle, Group, type SkImage } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ForwardedRef,
} from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import {
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useTheme } from '@/theme/theme-provider';

import { Ball, glyphPrint, restingPose, type BallArt, type BallPose } from '../ball';
import { ballRotation } from '../ball/sphere';
import { rollPerDegree, yawAt, type DialSpot } from './dial-layout';
import {
  newTrack,
  placeTrack,
  printGate,
  startRoll,
  startSpin,
  stepTrack,
  type DialTrack,
} from './dial-motion';

/** The most balls a round has. */
export const DIAL_SEATS = 6;

/** The print on the dial's balls is 0.671 of the radius each side (data-gs), the logo's 0.62. */
export const DIAL_PRINT_SCALE = 0.671 / 0.62;
const PRINT_SCALE = DIAL_PRINT_SCALE;
/**
 * Seen a little from above (the walkthrough's dial pitch): the balls spin about an axis tipped
 * towards you. Every pose has pitch = restPitch = DIAL_PITCH, so a ball at rest (yaw a whole turn)
 * shows its print straight on.
 */
export const DIAL_PITCH = 0.35;
/** The walkthrough rolls every ball as a 72 radius ball, whatever its drawn size. */
const ROLL_RADIUS = 72;
/** A tumble the dial starts by itself, to change the print on a still ball in view. */
const TUMBLE = { turns: 1, duration: 760, tilt: 0.25 };

export interface DialBall {
  /** Its seat on the dial (0–5), fixed for the round. */
  seat: number;
  /** The ball's colour (BallColor.print). */
  color: string;
}

export interface DialGeometry {
  /** The dial's centre and radius, in the canvas's points. */
  cx: number;
  cy: number;
  radius: number;
  /** The balls' diameter. */
  size: number;
}

export interface BallDialHandle {
  /** Puts a ball at a spot at once; with a glyph, that shows at once too (out of sight). */
  place: (seat: number, spot: DialSpot, glyph?: string) => void;
  /** Rolls a ball from where it is to a spot (`fromRest`: its live spot until now). */
  roll: (seat: number, to: DialSpot, fromRest: number, duration: number) => void;
  /** A putt: the ball tumbles over. */
  spin: (seat: number, turns: number, heading: number, tilt: number, duration: number) => void;
  /**
   * The prints to show next, in turn (a putt count, "0" for the logo, or an initial). Each shows
   * the next time the print is round the back, or at once while the ball is out of sight; a still
   * ball in view tumbles to change. A count never changes while it faces you.
   */
  glyphs: (seat: number, queue: readonly string[]) => void;
  /**
   * Hole in one: calls `onStill` with the seat's pose once its ball is still (no roll, tumble or
   * print waiting), so another canvas can take the ball over from exactly where it is. The taker
   * hides it here (the pose's opacity) once it draws it itself.
   */
  lend: (seat: number, onStill: (pose: SharedValue<BallPose>) => void) => void;
  /** Shows a lent ball again (by then rolled out of sight). */
  giveBack: (seat: number) => void;
}

interface BallDialProps {
  art: BallArt | null;
  balls: readonly DialBall[];
  geometry: DialGeometry;
  style?: StyleProp<ViewStyle>;
}

function useSeatPoses(): SharedValue<BallPose>[] {
  const rest = () => restingPose(-1000, -1000, 144, { restPitch: DIAL_PITCH, shadow: 0 });
  const a = useSharedValue(rest());
  const b = useSharedValue(rest());
  const c = useSharedValue(rest());
  const d = useSharedValue(rest());
  const e = useSharedValue(rest());
  const f = useSharedValue(rest());
  return useMemo(() => [a, b, c, d, e, f], [a, b, c, d, e, f]);
}

/**
 * The In round dial: every ball of the round as a 3D shader `Ball` on one Skia canvas, each with
 * its soft round shadow. One frame callback on the UI thread moves them while a roll or a tumble
 * runs (or a new print waits) and switches itself off when everything is still, so a dial at rest
 * costs nothing and React never re-renders per frame. Off screen nothing runs.
 *
 * Reduce Motion: a roll or tumble jumps to its end, and a new print shows at once.
 */
export const BallDial = memo(
  forwardRef(function BallDial(
    { art, balls, geometry, style }: BallDialProps,
    ref: ForwardedRef<BallDialHandle>,
  ) {
    const theme = useTheme();
    const reduceMotion = useReducedMotion();
    const focused = useIsFocused();
    const poses = useSeatPoses();
    const tracks = useSharedValue<DialTrack[]>(
      Array.from({ length: DIAL_SEATS }, () => newTrack(-180, 0)),
    );
    const geo = useSharedValue(geometry);
    const perDegree = rollPerDegree(geometry.radius, ROLL_RADIUS);
    const nudge = theme.motion.putt.nudge;

    // What each seat shows, and what it shows next (one batch per `glyphs` call).
    const [shown, setShown] = useState<string[]>(() => Array(DIAL_SEATS).fill('0'));
    const queues = useRef<string[][]>(Array.from({ length: DIAL_SEATS }, () => []));
    const batches = useRef<number[]>(Array(DIAL_SEATS).fill(0));
    const show = useCallback((seat: number, glyph: string) => {
      setShown((now) => (now[seat] === glyph ? now : now.map((g, i) => (i === seat ? glyph : g))));
    }, []);
    /** From the UI thread: the print is round the back (or out of sight): show the next (or last). */
    const reveal = useCallback(
      (seat: number, batch: number, all: boolean) => {
        if (batch !== batches.current[seat]) return;
        const queue = queues.current[seat];
        const glyph = all ? queue.at(-1) : queue[0];
        if (glyph === undefined) return;
        queues.current[seat] = all ? [] : queue.slice(1);
        show(seat, glyph);
      },
      [show],
    );

    /** Writes a seat's pose from its track (on the UI thread). */
    const write = useCallback(
      (seat: number) => {
        'worklet';
        const t = tracks.get()[seat];
        const g = geo.get();
        const p = poses[seat].get();
        const a = (t.angle * Math.PI) / 180;
        const push = t.nudge * g.size;
        p.x = g.cx + g.radius * Math.sin(a) + push * Math.cos(t.heading);
        p.y = g.cy - g.radius * Math.cos(a) - push * Math.sin(t.heading);
        p.size = g.size;
        p.yaw = t.yaw;
        p.turnX = t.axisX;
        p.turnY = t.axisY;
        p.turnZ = t.axisZ;
        p.turnAngle = t.turn;
        poses[seat].modify();
      },
      [geo, poses, tracks],
    );

    // Bumped by each command; the frame callback reports the last one it saw when it goes idle.
    const generation = useRef(0);
    const frameRef = useRef<ReturnType<typeof useFrameCallback> | null>(null);
    const idle = useCallback((gen: number) => {
      if (gen === generation.current) frameRef.current?.setActive(false);
    }, []);
    const seenGeneration = useSharedValue(0);
    const rotation = useSharedValue<number[]>(Array(9).fill(0));
    // A ball to lend once it is still (see `lend`): its seat, or -1.
    const lending = useSharedValue(-1);
    const lendCallbacks = useRef(new Map<number, (pose: SharedValue<BallPose>) => void>());
    const lent = useCallback(
      (seat: number) => {
        const onStill = lendCallbacks.current.get(seat);
        lendCallbacks.current.delete(seat);
        onStill?.(poses[seat]);
      },
      [poses],
    );

    const frame = useFrameCallback((info) => {
      'worklet';
      let busy = false;
      const all = tracks.get();
      const g = geo.get();
      for (let seat = 0; seat < DIAL_SEATS; seat++) {
        const t = all[seat];
        if (!t.rolling && !t.spinning && t.pending <= 0) continue;
        if (t.rolling || t.spinning) {
          stepTrack(t, info.timestamp);
          write(seat);
        }
        // Where the print faces now, and whether the ball is in view.
        const m = ballRotation(
          rotation.get(),
          t.yaw,
          DIAL_PITCH,
          0,
          DIAL_PITCH,
          t.axisX,
          t.axisY,
          t.axisZ,
          t.turn,
        );
        const a = (t.angle * Math.PI) / 180;
        const inSight = Math.cos(a) > 0 && Math.abs(g.radius * Math.sin(a)) < g.cx + g.size / 2;
        const gate = printGate(t, m[8], inSight);
        if (gate === 'next') {
          t.pending -= 1;
          scheduleOnRN(reveal, seat, t.batch, false);
        } else if (gate === 'all') {
          t.pending = 0;
          scheduleOnRN(reveal, seat, t.batch, true);
        } else if (gate === 'tumble') {
          const heading = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5);
          const tilt = (Math.random() - 0.5) * 2 * TUMBLE.tilt;
          startSpin(t, TUMBLE.turns, heading, tilt, TUMBLE.duration, nudge);
        }
        if (t.rolling || t.spinning || t.pending > 0) busy = true;
      }
      const lend = lending.get();
      if (lend >= 0) {
        const t = all[lend];
        if (!t.rolling && !t.spinning && t.pending <= 0) {
          lending.set(-1);
          scheduleOnRN(lent, lend);
        } else busy = true;
      }
      if (!busy) scheduleOnRN(idle, seenGeneration.get());
    }, false);
    useEffect(() => {
      frameRef.current = frame;
    }, [frame]);

    const wake = useCallback(() => {
      generation.current += 1;
      const gen = generation.current;
      scheduleOnUI(() => {
        'worklet';
        seenGeneration.set(gen);
      });
      if (focused) frame.setActive(true);
    }, [focused, frame, seenGeneration]);

    // Off screen nothing runs; back on screen, whatever was moving finishes.
    useEffect(() => {
      frame.setActive(focused);
    }, [focused, frame]);

    // A new layout: every ball keeps its place on the dial.
    useEffect(() => {
      scheduleOnUI(
        (gm: DialGeometry) => {
          'worklet';
          geo.set(gm);
          for (let seat = 0; seat < DIAL_SEATS; seat++) write(seat);
        },
        { ...geometry },
      );
    }, [geo, geometry, write]);

    const place = useCallback(
      (seat: number, spot: DialSpot, glyph?: string) => {
        const clear = glyph !== undefined;
        if (clear) {
          batches.current[seat] += 1;
          queues.current[seat] = [];
          show(seat, glyph);
        }
        scheduleOnUI(
          (s: number, angle: number, y: number, drop: boolean) => {
            'worklet';
            const t = tracks.get()[s];
            placeTrack(t, angle, y);
            if (drop) t.pending = 0;
            write(s);
          },
          seat,
          spot.angle,
          yawAt(spot, perDegree),
          clear,
        );
      },
      [perDegree, show, tracks, write],
    );

    useImperativeHandle(
      ref,
      () => ({
        place,
        roll(seat, to, fromRest, duration) {
          const yaw = yawAt(to, perDegree);
          const shift = perDegree * (fromRest - to.rest);
          if (reduceMotion || duration <= 0) {
            place(seat, to);
            return;
          }
          scheduleOnUI(
            (s: number, angle: number, y: number, sh: number, ms: number) => {
              'worklet';
              startRoll(tracks.get()[s], angle, y, sh, ms);
            },
            seat,
            to.angle,
            yaw,
            shift,
            duration,
          );
          wake();
        },
        spin(seat, turns, heading, tilt, duration) {
          if (reduceMotion) return;
          scheduleOnUI(
            (s: number, n: number, h: number, ti: number, ms: number, k: number) => {
              'worklet';
              startSpin(tracks.get()[s], n, h, ti, ms, k);
            },
            seat,
            turns,
            heading,
            tilt,
            duration,
            nudge,
          );
          wake();
        },
        glyphs(seat, queue) {
          if (queue.length === 0) return;
          batches.current[seat] += 1;
          if (reduceMotion) {
            // Nothing turns, so it simply changes.
            queues.current[seat] = [];
            show(seat, queue[queue.length - 1]);
            return;
          }
          queues.current[seat] = [...queue];
          scheduleOnUI(
            (s: number, n: number, batch: number) => {
              'worklet';
              const t = tracks.get()[s];
              t.pending = n;
              t.batch = batch;
            },
            seat,
            queue.length,
            batches.current[seat],
          );
          wake();
        },
        lend(seat, onStill) {
          lendCallbacks.current.set(seat, onStill);
          scheduleOnUI((s: number) => {
            'worklet';
            lending.set(s);
          }, seat);
          wake();
        },
        giveBack(seat) {
          scheduleOnUI((s: number) => {
            'worklet';
            poses[s].get().opacity = 1;
            poses[s].modify();
          }, seat);
        },
      }),
      [lending, nudge, perDegree, place, poses, reduceMotion, show, tracks, wake],
    );

    return (
      <Canvas style={[StyleSheet.absoluteFill, style]} colorSpace="srgb" pointerEvents="none">
        {art
          ? balls.map((ball) => (
              <DialSeat
                key={ball.seat}
                art={art}
                seat={ball.seat}
                color={ball.color}
                print={glyphPrint(theme.venue, shown[ball.seat] ?? '0')}
                pose={poses[ball.seat]}
                geo={geo}
                tracks={tracks}
                shadowColor={theme.colors.ballShadow}
                shadow={theme.round}
              />
            ))
          : null}
      </Canvas>
    );
  }),
);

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

/** One ball on the dial, with its shadow (the ball's circle, right and down, blurred). */
const DialSeat = memo(function DialSeat({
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
    // The shadow follows the roll, not the putt's nudge.
    pose.get();
    const t = tracks.get()[seat];
    const g = geo.get();
    const k = g.size / shadow.ball;
    const a = (t.angle * Math.PI) / 180;
    return {
      x: g.cx + g.radius * Math.sin(a) + shadow.shadowX * k,
      y: g.cy - g.radius * Math.cos(a) + shadow.shadowY * k,
    };
  });
  const cx = useDerivedValue(() => centre.get().x);
  const cy = useDerivedValue(() => centre.get().y);
  const r = useDerivedValue(() => geo.get().size / 2);
  const blur = useDerivedValue(() => (shadow.shadowBlur * geo.get().size) / shadow.ball);
  // A ball lent to the Hole in one moment is hidden here, its shadow with it.
  const opacity = useDerivedValue(() => pose.get().opacity);
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={r} color={shadowColor} opacity={opacity}>
        <BlurMask blur={blur} style="normal" />
      </Circle>
      <Ball art={art} color={color} pose={pose} printScale={PRINT_SCALE} print={print} />
    </Group>
  );
});
