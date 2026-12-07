import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';

import { shakeHaptic, useTimeline } from '@/components/motion';
import { cleanName, type BallId, type Player } from '@/domain';
import type { SendResult } from '@/round';

import {
  claimRefusedMessage,
  MESSAGES,
  nameForField,
  pickedBall,
  pickFlow,
  takenMessage,
  type PickFlowAction,
  type PickFlowState,
  type Seat,
} from './pick-flow';

/** Timing from the walkthrough (PK_TL, PK_BK; Scr_name's go and back), in ms after the tap. */
export const PICK_TIMING = {
  /** Up: Your name's words come in while the ball is landing. */
  landed: 840,
  /** Back: Pick your ball is back and the selection ring closes round the ball. */
  returned: 580,
  /** Continue: the ball has rolled into its seat on Your group (SEAT.to). */
  seated: 1000,
  /** Back from Your group: the ball is back up on Your name's spot (SEAT.from). */
  unseated: 800,
} as const;

/** What the screen does with the ball; the flow says when. */
export interface HeroControls {
  /** The picked flat ball turns 3D and rises and spins up to its spot on Your name. */
  rise: (ball: BallId) => void;
  /** It rewinds down into its seat and turns flat again. */
  back: (ball: BallId) => void;
  /** Your name → Your group: it rolls into its seat in your row and turns flat. */
  toSeat: (ball: BallId) => void;
  /** Your group → Your name: it rolls out of its seat, 3D again, and sways. */
  fromSeat: (ball: BallId) => void;
}

interface UsePickFlowOptions {
  seats: readonly Seat[];
  players: readonly Player[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  hero: HeroControls;
  toast: { show: (message: string) => void; hide: () => void };
  /** Where the screen starts (startingFlow). */
  initial: PickFlowState;
  /** Join the round: sends the names still being typed on Your group. False if one was turned down. */
  flushNames: () => Promise<boolean>;
  /** Back from Pick your ball: leave the round. */
  onLeave: () => void;
  /** Join the round: on to the round. */
  onJoin: () => void;
  reduceMotion: boolean;
}

export function usePickFlow({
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
}: UsePickFlowOptions) {
  const [state, dispatch] = useReducer(pickFlow, initial);
  const { later, clear } = useTimeline(reduceMotion);
  // The latest state and round, readable in callbacks (see use-join-flow.ts).
  const current = useRef<PickFlowState>(initial);
  const round = useRef({ seats, players });
  useEffect(() => {
    round.current = { seats, players };
  }, [players, seats]);

  const send = useCallback((action: PickFlowAction) => {
    const before = current.current;
    const after = pickFlow(before, action);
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
      if (send({ type: 'select', ball })) void Haptics.selectionAsync();
    },
    [send, toast],
  );

  const rise = useCallback(
    (ball: BallId) => {
      const player = round.current.players.find((p) => p.ball === ball);
      if (!send({ type: 'rise', name: nameForField(player) })) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
      toast.show(MESSAGES.noPick);
      return;
    }
    toast.hide();
    const seat = all.find((s) => s.ball === ball);
    if (seat?.mine) {
      rise(ball);
      return;
    }
    send({ type: 'claim' });
    // Holding another ball (back after a relaunch): let go of it first.
    const held = all.find((s) => s.mine);
    if (held) await releaseBall(held.ball);
    const result = await claimBall(ball);
    if (result.ok) {
      rise(ball);
      return;
    }
    send({ type: 'refused' });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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
      // Back to Your name: the ball stays yours (it was locked in when you went on).
      if (!send({ type: 'back' })) return;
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
      if (!result.ok) toast.show(MESSAGES.unreachable);
    });
  }, [clear, hero, later, onLeave, releaseBall, send, toast]);

  const typeName = useCallback((name: string) => send({ type: 'typed', name }), [send]);

  const continueOn = useCallback(async () => {
    const ball = pickedBall(round.current.seats, current.current.selected);
    if (!ball || current.current.phase !== 'name') return;
    // A name is needed: the field says so (and shakes).
    if (cleanName(current.current.name) === '') {
      send({ type: 'noName' });
      shakeHaptic();
      AccessibilityInfo.announceForAccessibility(MESSAGES.noName);
      return;
    }
    if (!send({ type: 'save' })) return;
    Keyboard.dismiss();
    const result = await nameBall(ball, cleanName(current.current.name));
    if (!result.ok) {
      send({ type: 'saved' });
      toast.show(MESSAGES.unreachable);
      return;
    }
    // On to Your group: the ball rolls into your seat.
    if (!send({ type: 'seat' })) return;
    clear();
    hero.toSeat(ball);
    later(PICK_TIMING.seated, () => send({ type: 'seated' }));
  }, [clear, hero, later, nameBall, send, toast]);

  const join = useCallback(async () => {
    if (!send({ type: 'join' })) return;
    Keyboard.dismiss();
    const ok = await flushNames();
    send({ type: 'joinDone' });
    if (ok) onJoin();
  }, [flushNames, onJoin, send]);

  return { state, picked, tapSeat, confirm, back, typeName, continueOn, join };
}
