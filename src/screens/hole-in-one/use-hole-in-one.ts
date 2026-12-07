import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { AppState } from 'react-native';

import type { GameState, Round } from '@/domain';
import type { VenueFeatures } from '@/venue/types';

import {
  couponWaiting,
  emptyMoments,
  finishedAtOnce,
  firstUnseen,
  heldHoleInOne,
  holdTurn,
  momentContent,
  momentKind,
  moments,
  momentsBusy,
  unseenHolesInOne,
  type MomentContent,
} from './hole-in-one-view';
import type { MomentKind } from './moment-plan';

/**
 * Where the playing moment is, as the layer reports it from its clock:
 * - ball: the hole opens and the ball drops in (the label and the dial line make room);
 * - coupon: the ticket rises (the list dims, the nav goes down);
 * - wait: the ticket has landed, its buttons take a tap;
 * - back: a button was tapped, the ticket drops into the Order tab;
 * - dropped: it is in the Order tab (its dot pops);
 * - passed: the turn has moved on; the moment finishes as the next ball rolls in.
 */
export type MomentStep = 'ball' | 'coupon' | 'wait' | 'back' | 'dropped' | 'passed';

export interface PlayingMoment {
  id: number;
  kind: MomentKind;
  content: MomentContent;
}

export interface HoleInOneState {
  /** The game as the screen shows it: the turn held on the ball that holed until its moment lets go. */
  shownGame: GameState;
  /** The moment the layer plays (it takes the ball over once the dial has it still), or null. */
  moment: PlayingMoment | null;
  /** How far the playing moment is (null: none, or its ball is still settling). */
  step: MomentStep | null;
  /** A moment plays or waits: Results waits for it. */
  busy: boolean;
  /** The dot on the Order tab: the coupon waits there (not while it is still on its way). */
  badge: boolean;
  /** Passes on how far the layer is. */
  onStep: (id: number, step: MomentStep | 'started' | 'ended') => void;
}

/** The app is in front (not in the background, nor behind Control Centre or a call). */
const inFront = (state: string | null | undefined) =>
  state !== 'background' && state !== 'inactive';

function useAppActive(): boolean {
  const [active, setActive] = useState(inFront(AppState.currentState));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(inFront(state)));
    return () => sub.remove();
  }, []);
  return active;
}

/**
 * Hole in one (docs/screens/hole-in-one.md): finds each new hole in one in the game, plays its
 * moment one at a time, and holds the turn on screen while it plays. One that comes in while it
 * cannot play (Scores, Fix a score or Your group open, the round not on the hole view, the app in
 * the background) or with the rest of the round at once is skipped: seen, never played later. A
 * skipped first one still gives the coupon (the game has it), so the Order tab's dot shows.
 */
export function useHoleInOne({
  game,
  round,
  features,
  skipped,
}: {
  game: GameState;
  round: Round;
  features: VenueFeatures;
  /** It cannot play now (see above). */
  skipped: boolean;
}): HoleInOneState {
  const active = useAppActive();
  // Those already in the game as the screen comes in (a relaunch) have been seen.
  const [seen] = useState(() => {
    const set = new Set<string>();
    unseenHolesInOne(set, game.holesInOne);
    return set;
  });
  const [state, dispatch] = useReducer(moments, undefined, emptyMoments);
  const [step, setStep] = useState<{ id: number; step: MomentStep } | null>(null);
  // The coupon moment whose ticket has dropped into the Order tab (it drops after the pass).
  const [dropped, setDropped] = useState<number | null>(null);

  const [lastGame, setLastGame] = useState(game);
  const [atOnce, setAtOnce] = useState(false);
  if (lastGame !== game) {
    setLastGame(game);
    setAtOnce(finishedAtOnce(lastGame, game));
  }

  const cannot = skipped || !active || atOnce;
  useEffect(() => {
    const fresh = unseenHolesInOne(seen, game.holesInOne);
    if (fresh.length === 0 || cannot) return;
    dispatch({
      type: 'found',
      found: fresh.map((hio) => ({ hio, kind: momentKind(game, hio, features) })),
    });
  }, [cannot, features, game, seen]);

  const onStep = useCallback((id: number, next: MomentStep | 'started' | 'ended') => {
    if (next === 'started') {
      dispatch({ type: 'started', id });
      setStep({ id, step: 'ball' });
    } else if (next === 'ended') {
      dispatch({ type: 'ended', id });
      setStep((now) => (now?.id === id ? null : now));
    } else if (next === 'dropped') {
      setDropped(id);
    } else {
      if (next === 'passed') dispatch({ type: 'passed', id });
      setStep((now) => (now === null || now.id === id ? { id, step: next } : now));
    }
  }, []);

  // The hold starts in the render the hole in one arrives in, before the effect above queues it:
  // otherwise the dial gets one render of the turn passed, starts rolling the balls on, and has
  // to roll them back when the hold comes in.
  const arriving = cannot ? null : firstUnseen(seen, game.holesInOne);
  const held = heldHoleInOne(state) ?? arriving;
  const shownGame = useMemo(() => (held ? holdTurn(game, round, held) : game), [game, held, round]);

  const { current } = state;
  const moment = useMemo<PlayingMoment | null>(
    () =>
      current
        ? {
            id: current.id,
            kind: current.kind,
            content: momentContent(game, round, current.hio, current.kind),
          }
        : null,
    // The words are fixed once it starts (a name typed meanwhile does not change them).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current?.id],
  );

  const currentStep = step && current && step.id === current.id ? step.step : null;
  // The coupon is on its way to the Order tab until it drops in: no dot yet.
  const couponInFlight =
    (current?.kind === 'coupon' && dropped !== current.id) ||
    state.queue.some((m) => m.kind === 'coupon');

  return {
    shownGame,
    moment,
    step: currentStep,
    busy: momentsBusy(state),
    badge: couponWaiting(game, features) && !couponInFlight,
    onStep,
  };
}
