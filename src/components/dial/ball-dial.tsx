import { useIsFocused } from 'expo-router';
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ForwardedRef,
} from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import {
  useReducedMotion,
  useSharedValue,
  type FrameInfo,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useTheme } from '@/theme/theme-provider';

import { glyphPrint, type BallArt, type BallPose } from '../ball';
import { spinHaptic } from '../motion/haptics';
import { Canvas } from '../skia-canvas';
import { rollPerDegree, yawAt, type DialSpot } from './dial-layout';
import { newTrack, placeTrack, printGate, stepTrack, type DialTrack } from './dial-motion';
import { movesBalls, poseSeat, printFacing } from './dial-pose';
import { DialSeat, type DialGeometry } from './dial-seat';
import {
  clearDialSpin,
  isSpun,
  restingDialSpin,
  rollAway,
  seatInSpot,
  spunTurn,
  stepDialSpin,
  strike,
  takeOver,
} from './dial-spin';
import { SpinTarget } from './spin-target';
import { useDialSpin } from './use-dial-spin';
import { useSeatGlyphs } from './use-seat-glyphs';
import { useSeatPoses } from './use-seat-poses';
import { useWakingFrame } from './use-waking-frame';

export { DIAL_PITCH } from './dial-pose';
export { DIAL_PRINT_SCALE } from './dial-seat';

const DIAL_SEATS = 6;

const ROLL_RADIUS = 72;
const TUMBLE = { turns: 1, duration: 760, tilt: 0.25 };

export interface DialBall {
  seat: number;
  color: string;
}

export interface BallDialHandle {
  place: (seat: number, spot: DialSpot, glyph?: string) => void;
  roll: (seat: number, to: DialSpot, fromRest: number, duration: number) => void;
  spin: (seat: number, turns: number, heading: number, tilt: number, duration: number) => void;
  glyphs: (seat: number, queue: readonly string[]) => void;
  lend: (seat: number, onStill: (pose: SharedValue<BallPose>) => void) => void;
}

interface BallDialProps {
  art: BallArt | null;
  balls: readonly DialBall[];
  geometry: DialGeometry;
  spinnable?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const BallDial = memo(
  forwardRef(function BallDial(
    { art, balls, geometry, spinnable = false, style }: BallDialProps,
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
    const dialSpin = useSharedValue(restingDialSpin());
    const inSpot = useSharedValue(-1);
    const perDegree = rollPerDegree(geometry.radius, ROLL_RADIUS);
    const nudge = theme.motion.putt.nudge;

    const { shown, showNow, enqueue, reveal } = useSeatGlyphs(DIAL_SEATS);

    const write = useCallback(
      (seat: number) => {
        'worklet';
        poseSeat(poses[seat].get(), tracks.get()[seat], geo.get(), spunTurn(dialSpin.get(), seat));
        poses[seat].modify();
      },
      [dialSpin, geo, poses, tracks],
    );

    const rotation = useSharedValue<number[]>(Array(9).fill(0));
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

    const step = (info: FrameInfo) => {
      'worklet';
      let busy = false;
      const d = dialSpin.get();
      const spun = isSpun(d, d.seat) ? d.seat : -1;
      const haptic = stepDialSpin(d, info.timestamp, (info.timeSincePreviousFrame ?? 16) / 1000);
      if (haptic) scheduleOnRN(spinHaptic, haptic, Date.now());
      const all = tracks.get();
      const g = geo.get();
      for (let seat = 0; seat < DIAL_SEATS; seat++) {
        const t = all[seat];
        const moving = t.rolling || t.spinning;
        if (!moving && seat !== spun && t.pending <= 0) continue;
        if (moving) stepTrack(t, info.timestamp);
        if (moving || seat === spun) write(seat);
        const a = (t.angle * Math.PI) / 180;
        const inSight = Math.cos(a) > 0 && Math.abs(g.radius * Math.sin(a)) < g.cx + g.size / 2;
        const gate = printGate(t, printFacing(poses[seat].get(), rotation.get()), inSight);
        if (gate === 'next') {
          t.pending -= 1;
          scheduleOnRN(reveal, seat, t.batch, false);
        } else if (gate === 'all') {
          t.pending = 0;
          scheduleOnRN(reveal, seat, t.batch, true);
        } else if (gate === 'tumble') {
          const heading = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5);
          const tilt = (Math.random() - 0.5) * 2 * TUMBLE.tilt;
          strike(t, d, seat, TUMBLE.turns, heading, tilt, TUMBLE.duration, nudge);
        }
        if (t.rolling || t.spinning || t.pending > 0 || isSpun(d, seat)) busy = true;
      }
      const lend = lending.get();
      if (lend >= 0) {
        const t = all[lend];
        if (!t.rolling && !t.spinning && t.pending <= 0 && !isSpun(d, lend)) {
          lending.set(-1);
          scheduleOnRN(lent, lend);
        } else busy = true;
      }
      inSpot.set(seatInSpot(all));
      return busy;
    };
    const wake = useWakingFrame(step, focused);

    const { gesture, letGo } = useDialSpin({
      dialSpin,
      inSpot,
      tracks,
      poses,
      spinnable,
      focused,
      write,
      wake,
    });

    useEffect(() => {
      scheduleOnUI(
        (gm: DialGeometry) => {
          'worklet';
          if (movesBalls(geo.get(), gm)) clearDialSpin(dialSpin.get());
          geo.set(gm);
          for (let seat = 0; seat < DIAL_SEATS; seat++) write(seat);
        },
        { ...geometry },
      );
    }, [dialSpin, geo, geometry, write]);

    const place = useCallback(
      (seat: number, spot: DialSpot, glyph?: string) => {
        const clear = glyph !== undefined;
        if (clear) showNow(seat, glyph);
        scheduleOnUI(
          (s: number, angle: number, y: number, drop: boolean) => {
            'worklet';
            const t = tracks.get()[s];
            placeTrack(t, angle, y);
            if (drop) t.pending = 0;
            takeOver(dialSpin.get(), s, 0);
            inSpot.set(seatInSpot(tracks.get()));
            write(s);
          },
          seat,
          spot.angle,
          yawAt(spot, perDegree),
          clear,
        );
      },
      [dialSpin, inSpot, perDegree, showNow, tracks, write],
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
              rollAway(tracks.get()[s], dialSpin.get(), s, angle, y, sh, ms);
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
          if (reduceMotion) {
            letGo(seat);
            return;
          }
          scheduleOnUI(
            (s: number, n: number, h: number, ti: number, ms: number, k: number) => {
              'worklet';
              strike(tracks.get()[s], dialSpin.get(), s, n, h, ti, ms, k);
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
          if (reduceMotion) {
            showNow(seat, queue[queue.length - 1]);
            return;
          }
          scheduleOnUI(
            (s: number, n: number, batch: number) => {
              'worklet';
              const t = tracks.get()[s];
              t.pending = n;
              t.batch = batch;
            },
            seat,
            queue.length,
            enqueue(seat, queue),
          );
          wake();
        },
        lend(seat, onStill) {
          lendCallbacks.current.set(seat, onStill);
          letGo(seat);
          scheduleOnUI((s: number) => {
            'worklet';
            lending.set(s);
          }, seat);
          wake();
        },
      }),
      [
        dialSpin,
        enqueue,
        lending,
        letGo,
        nudge,
        perDegree,
        place,
        reduceMotion,
        showNow,
        tracks,
        wake,
      ],
    );

    return (
      <>
        {/* Flat: Skia's web canvas spreads its style into a DOM style, so an array would break it. */}
        <Canvas
          style={StyleSheet.flatten([StyleSheet.absoluteFill, style])}
          colorSpace="srgb"
          pointerEvents="none"
        >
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
        <SpinTarget gesture={gesture} geometry={geometry} />
      </>
    );
  }),
);
