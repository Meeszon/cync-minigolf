// Pick your ball → Your name, as one screen (the walkthrough's Scr_pick, transition B): tap the
// seat ball whose logo color matches the ball in your hand, tap "This is my ball", and the ball
// rises and spins up into Your name, where you type your name. The claim and the name go through
// the round store; another phone can take a ball first.

import { ballColors } from '@/components/ball/ball-colors';
import type { Ball, BallId, Player } from '@/domain';
import type { SendRejection } from '@/round';

/** One ball of the round, as Pick your ball shows it. */
export interface Seat {
  ball: BallId;
  colorName: string;
  /** The logo color printed on it. */
  print: string;
  /** Another phone has it. */
  taken: boolean;
  /** This phone has it. */
  mine: boolean;
  /** Under the ball: its color, or the name of the player who has it. */
  label: string;
  /** The name of the player who has it, if they typed one. */
  holder: string | null;
}

/** The round's balls in group order, with who has which. */
export function seatsFor(
  balls: readonly Ball[],
  players: readonly Player[],
  claimedBall: BallId | null,
): Seat[] {
  return balls.map((ball) => {
    const player = players.find((p) => p.ball === ball.id);
    const mine = ball.id === claimedBall;
    const taken = !mine && (player?.claimed ?? false);
    const holder = taken && player?.named ? player.name : null;
    return {
      ball: ball.id,
      colorName: ball.colorName,
      print: printFor(ball.colorName),
      taken,
      mine,
      label: holder ?? ball.colorName,
      holder,
    };
  });
}

/** The logo color of a ball, by its color name. */
export function printFor(colorName: string): string {
  const color = ballColors.find((c) => c.name.toLowerCase() === colorName.toLowerCase());
  return (color ?? ballColors[0]).print;
}

/**
 * The ball that is picked: the ball that was tapped while it is free (or this phone's), else the
 * ball this phone holds (after a relaunch), else the only free ball left (it is picked for you).
 */
export function pickedBall(seats: readonly Seat[], selected: BallId | null): BallId | null {
  const tapped = seats.find((s) => s.ball === selected);
  if (tapped && !tapped.taken) return tapped.ball;
  const mine = seats.find((s) => s.mine);
  if (mine) return mine.ball;
  const free = seats.filter((s) => !s.taken);
  return free.length === 1 ? free[0].ball : null;
}

/** A name as it is sent: trimmed, at most 12 characters. */
export function cleanName(typed: string, maxLength = NAME_MAX_LENGTH): string {
  return typed.trim().slice(0, maxLength).trim();
}

export const NAME_MAX_LENGTH = 12;

/** What the name field starts with: the name typed before, or nothing. */
export function nameForField(player: Player | undefined): string {
  return player?.named ? player.name : '';
}

// ---------------------------------------------------------------------------------------------
// What the screen says.

export const MESSAGES = {
  noPick: 'Tap the ball with the same logo color as yours.',
  noName: 'Type your name to go on.',
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

/** Tapping a ball another phone has (the walkthrough's line). */
export function takenMessage(seat: Seat): string {
  const color = seat.colorName.toLowerCase();
  const who = seat.holder ?? 'Someone else';
  return `${who} has the ${color} ball. Ask them to swap if it is yours.`;
}

/** The round service turned the claim down (another phone got the ball first). */
export function claimRefusedMessage(reason: SendRejection, seat: Seat | undefined): string {
  const color = seat ? `the ${seat.colorName.toLowerCase()} ball` : 'that ball';
  switch (reason) {
    case 'ballTaken':
      return `Someone just took ${color}. Check the logo color on yours.`;
    case 'alreadyClaimed':
      return 'This phone already has a ball.';
    case 'notYourBall':
    case 'invalid':
    case 'unreachable':
      return MESSAGES.unreachable;
  }
}

// ---------------------------------------------------------------------------------------------
// The steps.

/**
 * - pick: the balls in their seats; tap one, then "This is my ball".
 * - claiming: the claim is with the round service.
 * - rising: the ball rises and spins up to Your name.
 * - name: Your name, the ball floating and swaying.
 * - saving: the name is with the round service.
 * - returning: Back: the ball rewinds down into its seat.
 */
export type PickPhase = 'pick' | 'claiming' | 'rising' | 'name' | 'saving' | 'returning';

export interface PickFlowState {
  phase: PickPhase;
  /** The ball last tapped (it may have been taken since). */
  selected: BallId | null;
  /** The name field. */
  name: string;
  /** Continue was tapped with no name: the field shows its error. */
  nameError: boolean;
  /** Goes up by one each time (the field shakes). */
  shakeCount: number;
}

export type PickFlowAction =
  | { type: 'select'; ball: BallId }
  | { type: 'claim' }
  /** The claim went through (or the ball was already this phone's): up it goes. */
  | { type: 'rise'; name: string }
  | { type: 'refused' }
  /** The ball has (almost) landed: Your name comes in. */
  | { type: 'landed' }
  | { type: 'back' }
  /** On the way back the ball is (almost) in its seat: Pick your ball is back. */
  | { type: 'returned' }
  | { type: 'typed'; name: string }
  /** Continue with no name. */
  | { type: 'noName' }
  | { type: 'save' }
  | { type: 'saved' };

export const initialPickFlow: PickFlowState = {
  phase: 'pick',
  selected: null,
  name: '',
  nameError: false,
  shakeCount: 0,
};

export function pickFlow(state: PickFlowState, action: PickFlowAction): PickFlowState {
  switch (action.type) {
    case 'select':
      return state.phase === 'pick' ? { ...state, selected: action.ball } : state;
    case 'claim':
      return state.phase === 'pick' ? { ...state, phase: 'claiming' } : state;
    case 'rise':
      return state.phase === 'pick' || state.phase === 'claiming'
        ? { ...state, phase: 'rising', name: action.name || state.name, nameError: false }
        : state;
    case 'refused':
      return state.phase === 'claiming' ? { ...state, phase: 'pick', selected: null } : state;
    case 'landed':
      return state.phase === 'rising' ? { ...state, phase: 'name' } : state;
    case 'back':
      return state.phase === 'rising' || state.phase === 'name'
        ? { ...state, phase: 'returning', nameError: false }
        : state;
    case 'returned':
      return state.phase === 'returning' ? { ...state, phase: 'pick' } : state;
    case 'typed':
      return state.phase === 'name'
        ? { ...state, name: action.name.slice(0, NAME_MAX_LENGTH), nameError: false }
        : state;
    case 'noName':
      return state.phase === 'name'
        ? { ...state, nameError: true, shakeCount: state.shakeCount + 1 }
        : state;
    case 'save':
      return state.phase === 'name' ? { ...state, phase: 'saving' } : state;
    case 'saved':
      return state.phase === 'saving' ? { ...state, phase: 'name' } : state;
  }
}

/** The pick content is away (the ball is up, or on its way): Your name's words show. */
export function isAway(phase: PickPhase): boolean {
  return phase === 'rising' || phase === 'name' || phase === 'saving';
}

/** Your name's content shows. */
export function isNaming(phase: PickPhase): boolean {
  return phase === 'name' || phase === 'saving';
}
