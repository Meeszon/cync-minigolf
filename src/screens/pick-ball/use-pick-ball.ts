import { useCallback, useEffect, useReducer, useRef } from 'react';
import { Keyboard } from 'react-native';

import { t } from '@/copy';
import { announce } from '@/components/announce';
import { haptics, useTimeline } from '@/components/motion';
import { cleanName, type BallId, type Player } from '@/domain';
import type { SendResult } from '@/round';

import {
  claimRefusedMessage,
  nameForField,
  pickedBall,
  pickReducer,
  takenMessage,
  type PickAction,
  type PickState,
  type Seat,
} from './pick-ball-view';

/** When each step's ball move has (almost) arrived, in ms after the tap. */
export const PICK_TIMING = {
  landed: 840,
  returned: 580,
  /** SEAT.to */
  seated: 1000,
  /** SEAT.from */
  unseated: 800,
} as const;

/** What the screen does with the ball; the flow says when. */
interface HeroControls {
  rise: (ball: BallId) => void;
  back: (ball: BallId) => void;
  /** Your name → Your group. */
  toSeat: (ball: BallId) => void;
  /** Your group → Your name. */
  fromSeat: (ball: BallId) => void;
}

interface UsePickBallOptions {
  seats: readonly Seat[];
  players: readonly Player[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  hero: HeroControls;
  toast: { show: (message: string) => void; hide: () => void };
  initial: PickState;
  /** Sends the names still being typed on Your group; false if one was turned down. */
  flushNames: () => Promise<boolean>;
  onLeave: () => void;
  onJoin: () => void;
  reduceMotion: boolean;
}

export function usePickBall({
  seats,
  players,
  claimBall,
  releaseBall,
  nameBall,
  hero,
  toast,
  initial,
  flushNames,
  onLeave,
  onJoin,
  reduceMotion,
}: UsePickBallOptions) {
  const [state, dispatch] = useReducer(pickReducer, initial);
  const { later, clear } = useTimeline(reduceMotion);
  // The latest state and round, readable in callbacks without re-creating them.
  const current = useRef<PickState>(initial);
  const round = useRef({ seats, players });
  const joinWhenSeated = useRef(false);
  useEffect(() => {
    round.current = { seats, players };
  }, [players, seats]);

  const send = useCallback((action: PickAction) => {
    const before = current.current;
    const after = pickReducer(before, action);
    current.current = after;
    dispatch(action);
    return after !== before;
  }, []);

  const picked = pickedBall(seats, state.selected);

  const tapSeat = useCallback(
    (ball: BallId) => {
      if (current.current.phase !== 'pick') return;
      const all = round.current.seats;
      const seat = all.find((s) => s.ball === ball);
      if (!seat) return;
      if (seat.taken) {
        toast.show(takenMessage(seat));
        return;
      }
      toast.hide();
      if (send({ type: 'select', ball })) haptics.tick();
    },
    [send, toast],
  );

  const rise = useCallback(
    (ball: BallId) => {
      const player = round.current.players.find((p) => p.ball === ball);
      if (!send({ type: 'rise', name: nameForField(player) })) return;
      haptics.tap();
      hero.rise(ball);
      later(PICK_TIMING.landed, () => send({ type: 'landed' }));
    },
    [hero, later, send],
  );

  const confirm = useCallback(async () => {
    if (current.current.phase !== 'pick') return;
    const all = round.current.seats;
    const ball = pickedBall(all, current.current.selected);
    if (!ball) {
      toast.show(t().pickBall.noPick);
      return;
    }
    toast.hide();
    const seat = all.find((s) => s.ball === ball);
    if (seat?.mine) {
      rise(ball);
      return;
    }
    send({ type: 'claim' });
    const held = all.find((s) => s.mine);
    if (held) await releaseBall(held.ball);
    const result = await claimBall(ball);
    if (result.ok) {
      rise(ball);
      return;
    }
    send({ type: 'refused' });
    haptics.error();
    toast.show(claimRefusedMessage(result.reason, seat));
  }, [claimBall, releaseBall, rise, send, toast]);

  const back = useCallback(() => {
    const { phase } = current.current;
    if (phase === 'pick') {
      onLeave();
      return;
    }
    const ball = pickedBall(round.current.seats, current.current.selected);
    if (!ball) return;
    if (phase === 'seating' || phase === 'group') {
      // The ball stays yours: it was locked in when you went on.
      if (!send({ type: 'back' })) return;
      joinWhenSeated.current = false;
      clear();
      Keyboard.dismiss();
      toast.hide();
      hero.fromSeat(ball);
      later(PICK_TIMING.unseated, () => send({ type: 'unseated' }));
      return;
    }
    if (!send({ type: 'back' })) return;
    clear();
    Keyboard.dismiss();
    toast.hide();
    hero.back(ball);
    later(PICK_TIMING.returned, () => send({ type: 'returned' }));
    // The choice is not locked in until the player goes on: the seat is free again.
    void releaseBall(ball).then((result) => {
      if (!result.ok) toast.show(t().error.unreachable);
    });
  }, [clear, hero, later, onLeave, releaseBall, send, toast]);

  const join = useCallback(async () => {
    if (current.current.phase === 'seating') {
      joinWhenSeated.current = true;
      return;
    }
    if (!send({ type: 'join' })) return;
    Keyboard.dismiss();
    const ok = await flushNames();
    send({ type: 'joinDone' });
    if (ok) onJoin();
  }, [flushNames, onJoin, send]);

  const typeName = useCallback((name: string) => send({ type: 'typed', name }), [send]);

  const continueOn = useCallback(async () => {
    const ball = pickedBall(round.current.seats, current.current.selected);
    if (!ball || current.current.phase !== 'name') return;
    if (cleanName(current.current.name) === '') {
      send({ type: 'noName' });
      haptics.error();
      announce(t().pickBall.noName);
      return;
    }
    if (!send({ type: 'save' })) return;
    Keyboard.dismiss();
    const result = await nameBall(ball, cleanName(current.current.name));
    if (!result.ok) {
      send({ type: 'saved' });
      toast.show(t().error.unreachable);
      return;
    }
    if (!send({ type: 'seat' })) return;
    clear();
    hero.toSeat(ball);
    joinWhenSeated.current = false;
    later(PICK_TIMING.seated, () => {
      send({ type: 'seated' });
      if (!joinWhenSeated.current) return;
      joinWhenSeated.current = false;
      void join();
    });
  }, [clear, hero, join, later, nameBall, send, toast]);

  return { state, picked, tapSeat, confirm, back, typeName, continueOn, join };
}
