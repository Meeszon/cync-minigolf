// Pick your ball → Your name → Your group, as one screen's pure state.

import { colorsOf, NAME_MAX_LENGTH, type Ball, type BallId, type Player } from '@/domain';
import type { HelpCopy } from '@/components/sheet/help-sheet';
import type { SendRejection } from '@/round';

import { HELP_COPY } from '../help-copy';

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
      print: colorsOf(ball.colorName).print,
      taken,
      mine,
      label: holder ?? ball.colorName,
      holder,
    };
  });
}

/** The tapped ball while free, else this phone's ball, else the only free ball left. */
export function pickedBall(seats: readonly Seat[], selected: BallId | null): BallId | null {
  const tapped = seats.find((s) => s.ball === selected);
  if (tapped && !tapped.taken) return tapped.ball;
  const mine = seats.find((s) => s.mine);
  if (mine) return mine.ball;
  const free = seats.filter((s) => !s.taken);
  return free.length === 1 ? free[0].ball : null;
}

/** What the name field starts with: the name typed before, or nothing. */
export function nameForField(player: Player | undefined): string {
  return player?.named ? player.name : '';
}

export const MESSAGES = {
  noPick: 'Tap the ball with the same logo color as yours.',
  noName: 'Type your name to go on.',
  unreachable: "Couldn't reach the round. Check your connection and try again.",
} as const;

/** Tapping a ball another phone has. */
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
    case 'noCoupon':
    case 'alreadyRedeemed':
    case 'unreachable':
      return MESSAGES.unreachable;
  }
}

/**
 * claiming/saving/joining wait on the round service; rising, returning, seating and unseating are
 * the ball's moves between Pick your ball, Your name and Your group.
 */
export type PickPhase =
  | 'pick'
  | 'claiming'
  | 'rising'
  | 'name'
  | 'saving'
  | 'returning'
  | 'seating'
  | 'group'
  | 'joining'
  | 'unseating';

export interface PickState {
  phase: PickPhase;
  /** The ball last tapped (it may have been taken since). */
  selected: BallId | null;
  name: string;
  /** Continue was tapped with no name: the field shows its error. */
  nameError: boolean;
  /** Goes up by one each time the field should shake. */
  shakeCount: number;
}

export type PickAction =
  | { type: 'select'; ball: BallId }
  | { type: 'claim' }
  /** The claim went through (or the ball was already this phone's). */
  | { type: 'rise'; name: string }
  | { type: 'refused' }
  | { type: 'landed' }
  | { type: 'back' }
  | { type: 'returned' }
  | { type: 'typed'; name: string }
  | { type: 'noName' }
  | { type: 'save' }
  /** The name was not taken in. */
  | { type: 'saved' }
  /** The name is in. */
  | { type: 'seat' }
  | { type: 'seated' }
  | { type: 'join' }
  /** Join the round is done (gone on, or a name was turned down). */
  | { type: 'joinDone' }
  | { type: 'unseated' };

export const initialPickState: PickState = {
  phase: 'pick',
  selected: null,
  name: '',
  nameError: false,
  shakeCount: 0,
};

/** After a relaunch past Your name, start on Your group; otherwise on Pick your ball. */
export function startingState(mine: Player | undefined): PickState {
  if (!mine?.claimed || !mine.named) return initialPickState;
  return { ...initialPickState, phase: 'group', selected: mine.ball, name: mine.name };
}

export function pickReducer(state: PickState, action: PickAction): PickState {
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
      if (state.phase === 'rising' || state.phase === 'name') {
        return { ...state, phase: 'returning', nameError: false };
      }
      return state.phase === 'seating' || state.phase === 'group'
        ? { ...state, phase: 'unseating' }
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
    case 'seat':
      return state.phase === 'saving' ? { ...state, phase: 'seating' } : state;
    case 'seated':
      return state.phase === 'seating' ? { ...state, phase: 'group' } : state;
    case 'join':
      return state.phase === 'group' ? { ...state, phase: 'joining' } : state;
    case 'joinDone':
      return state.phase === 'joining' ? { ...state, phase: 'group' } : state;
    case 'unseated':
      return state.phase === 'unseating' ? { ...state, phase: 'name' } : state;
  }
}

/** Your name or Your group shows (or the ball is on its way there). */
export function isAway(phase: PickPhase): boolean {
  return phase !== 'pick' && phase !== 'claiming' && phase !== 'returning';
}

export function isNaming(phase: PickPhase): boolean {
  return phase === 'name' || phase === 'saving' || phase === 'unseating';
}

export function isGrouping(phase: PickPhase): boolean {
  return phase === 'seating' || phase === 'group' || phase === 'joining';
}

export function pageTitle(phase: PickPhase): string {
  if (isGrouping(phase)) return 'Your group';
  return isAway(phase) ? 'Your name' : 'Your ball';
}

export function pageHelp(phase: PickPhase): HelpCopy {
  if (isGrouping(phase)) return HELP_COPY.yourGroup;
  return isAway(phase) ? HELP_COPY.yourName : HELP_COPY.pickBall;
}

/** VoiceOver: a seat ball. */
export function seatLabel(seat: Seat, picked: boolean): string {
  const ball = `${seat.colorName} ball`;
  if (seat.taken) return seat.holder ? `${ball}, taken by ${seat.holder}` : `${ball}, taken`;
  if (seat.mine) return `${ball}, yours`;
  return picked ? `${ball}, picked` : ball;
}
