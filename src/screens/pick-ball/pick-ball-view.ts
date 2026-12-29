import { t } from '@/copy';
import { colorsOf, type Ball, type BallId, type NameProblem, type Player } from '@/domain';
import type { HelpCopy } from '@/components/sheet/help-sheet';
import type { SendRejection } from '@/round';

export interface Seat {
  ball: BallId;
  colorName: string;
  print: string;
  taken: boolean;
  mine: boolean;
  label: string;
  holder: string | null;
}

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

export function pickedBall(seats: readonly Seat[], selected: BallId | null): BallId | null {
  const tapped = seats.find((s) => s.ball === selected);
  if (tapped && !tapped.taken) return tapped.ball;
  const mine = seats.find((s) => s.mine);
  if (mine) return mine.ball;
  const free = seats.filter((s) => !s.taken);
  return free.length === 1 ? free[0].ball : null;
}

export function nameForField(player: Player | undefined): string {
  return player?.named ? player.name : '';
}

export function nameProblemMessage(problem: NameProblem): string {
  switch (problem) {
    case 'empty':
      return t().pickBall.noName;
    case 'tooShort':
      return t().group.tooShort;
  }
}

export function takenMessage(seat: Seat): string {
  return t().pickBall.taken(seat.colorName, seat.holder);
}

export function noPickMessage(seats: readonly Seat[]): string {
  const { full, noPick } = t().pickBall;
  return seats.every((s) => s.taken) ? full : noPick;
}

export function claimRefusedMessage(reason: SendRejection, seat: Seat | undefined): string {
  switch (reason) {
    case 'ballTaken':
      return t().pickBall.justTaken(seat?.colorName ?? null);
    case 'alreadyClaimed':
      return t().pickBall.alreadyHasBall;
    case 'notYourBall':
    case 'invalid':
    case 'noCoupon':
    case 'alreadyRedeemed':
    case 'unreachable':
      return t().error.unreachable;
  }
}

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
  selected: BallId | null;
  name: string;
  nameError: NameProblem | null;
  shakeCount: number;
  swipedBack: boolean;
}

export type PickAction =
  | { type: 'select'; ball: BallId }
  | { type: 'claim' }
  | { type: 'rise'; name: string }
  | { type: 'refused' }
  | { type: 'landed' }
  | { type: 'back'; swiped?: boolean }
  | { type: 'returned' }
  | { type: 'typed'; name: string }
  | { type: 'refuseName'; problem: NameProblem }
  | { type: 'save' }
  | { type: 'saved' }
  | { type: 'seat' }
  | { type: 'seated' }
  | { type: 'join' }
  | { type: 'joinDone' }
  | { type: 'unseated' };

export const initialPickState: PickState = {
  phase: 'pick',
  selected: null,
  name: '',
  nameError: null,
  shakeCount: 0,
  swipedBack: false,
};

export function startingState(mine: Player | undefined): PickState {
  if (!mine) return initialPickState;
  if (!mine.named) return { ...initialPickState, phase: 'name', selected: mine.ball };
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
        ? { ...state, phase: 'rising', name: action.name || state.name, nameError: null }
        : state;
    case 'refused':
      return state.phase === 'claiming' ? { ...state, phase: 'pick', selected: null } : state;
    case 'landed':
      return state.phase === 'rising' ? { ...state, phase: 'name' } : state;
    case 'back':
      if (state.phase === 'rising' || state.phase === 'name') {
        return { ...state, phase: 'returning', nameError: null, swipedBack: !!action.swiped };
      }
      return state.phase === 'seating' || state.phase === 'group'
        ? { ...state, phase: 'unseating', swipedBack: !!action.swiped }
        : state;
    case 'returned':
      return state.phase === 'returning' ? { ...state, phase: 'pick' } : state;
    case 'typed':
      return state.phase === 'name' ? { ...state, name: action.name, nameError: null } : state;
    case 'refuseName':
      return state.phase === 'name'
        ? { ...state, nameError: action.problem, shakeCount: state.shakeCount + 1 }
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

export function isAway(phase: PickPhase): boolean {
  return phase !== 'pick' && phase !== 'claiming' && phase !== 'returning';
}

export function isNaming(phase: PickPhase): boolean {
  return phase === 'name' || phase === 'saving' || phase === 'unseating';
}

export function isGrouping(phase: PickPhase): boolean {
  return phase === 'seating' || phase === 'group' || phase === 'joining';
}

export function isGoingBack(phase: PickPhase): boolean {
  return phase === 'returning' || phase === 'unseating';
}

export const NAME_STEP = 1;
export const GROUP_STEP = 2;

export function stepOf(phase: PickPhase): number {
  if (isGrouping(phase)) return GROUP_STEP;
  return isAway(phase) ? NAME_STEP : 0;
}

export function outDir({ phase, swipedBack }: PickState): -1 | 0 {
  return isGoingBack(phase) && swipedBack ? 0 : -1;
}

export function swipesBack(phase: PickPhase, backLeavesRound: boolean): boolean {
  if (phase === 'pick') return !backLeavesRound;
  return phase === 'name' || phase === 'group';
}

export function pageTitle(phase: PickPhase): string {
  const { title } = t().pickBall;
  if (isGrouping(phase)) return title.group;
  return isAway(phase) ? title.name : title.pick;
}

export function pageHelp(phase: PickPhase): HelpCopy {
  if (isGrouping(phase)) return t().help.yourGroup;
  return isAway(phase) ? t().help.yourName : t().help.pickBall;
}

export function seatLabel(seat: Seat, picked: boolean): string {
  const state = seat.taken ? 'taken' : seat.mine ? 'mine' : picked ? 'picked' : 'free';
  return t().pickBall.seat(seat.colorName, state, seat.holder);
}
