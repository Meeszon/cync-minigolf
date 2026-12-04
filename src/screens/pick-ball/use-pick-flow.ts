import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';

import { shakeHaptic, useTimeline } from '@/components/motion';
import type { BallId, Player } from '@/domain';
import type { SendResult } from '@/round';

import {
  claimRefusedMessage,
  cleanName,
  initialPickFlow,
  MESSAGES,
  nameForField,
  pickedBall,
  pickFlow,
  takenMessage,
  type PickFlowAction,
  type PickFlowState,
  type Seat,
} from './pick-flow';

/** Timing from the walkthrough (PK_TL, PK_BK), in ms after the tap. */
export const PICK_TIMING = {
  /** Up: Your name's words come in while the ball is landing. */
  landed: 840,
  /** Back: Pick your ball is back and the selection ring closes round the ball. */
  returned: 580,
} as const;

/** What the screen does with the ball; the flow says when. */
export interface HeroControls {
  /** The picked flat ball turns 3D and rises and spins up to its spot on Your name. */
  rise: (ball: BallId) => void;
  /** It rewinds down into its seat and turns flat again. */
  back: (ball: BallId) => void;
}

interface UsePickFlowOptions {
  seats: readonly Seat[];
  players: readonly Player[];
  claimBall: (ball: BallId) => Promise<SendResult>;
  releaseBall: (ball: BallId) => Promise<SendResult>;
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  hero: HeroControls;
  toast: { show: (message: string) => void; hide: () => void };
  /** Back from Pick your ball: leave the round. */
  onLeave: () => void;
  /** The name is in: on to Your group. */
  onNamed: () => void;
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
  onLeave,
  onNamed,
  reduceMotion,
}: UsePickFlowOptions) {
  const [state, dispatch] = useReducer(pickFlow, initialPickFlow);
  const { later, clear } = useTimeline(reduceMotion);
  // The latest state and round, readable in callbacks (see use-join-flow.ts).
  const current = useRef<PickFlowState>(initialPickFlow);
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
    if (!ball || !send({ type: 'back' })) return;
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
    send({ type: 'saved' });
    if (result.ok) {
      onNamed();
      return;
    }
    toast.show(MESSAGES.unreachable);
  }, [nameBall, onNamed, send, toast]);

  return { state, picked, tapSeat, confirm, back, typeName, continueOn };
}
