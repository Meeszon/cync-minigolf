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
 * Where the playing moment is, as the layer reports it from its clock. After a coupon button:
 * `back` for Keep playing, `ordered` for Order your drink.
 */
export type MomentStep = 'ball' | 'coupon' | 'wait' | 'back' | 'ordered' | 'dropped' | 'passed';

export interface PlayingMoment {
  id: number;
  kind: MomentKind;
  content: MomentContent;
}

interface HoleInOneState {
  /** The game as shown: the turn held on the ball that holed until its moment lets go. */
  shownGame: GameState;
  moment: PlayingMoment | null;
  /** null: none, or its ball is still settling. */
  step: MomentStep | null;
  /** Results waits while this is true. */
  busy: boolean;
  /** The Order tab's dot. */
  badge: boolean;
  onStep: (id: number, step: MomentStep | 'started' | 'ended') => void;
}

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
 * Plays each new hole in one's moment, one at a time, holding the turn meanwhile. One that comes in
 * while it can't play is skipped for good (CONTEXT: it plays only on the hole view).
 */
export function useHoleInOne({
  game,
  round,
  features,
  skipped,
  covered,
}: {
  game: GameState;
  round: Round;
  features: VenueFeatures;
  /** Not on the hole view (Scores, Fix a score or Your group open). */
  skipped: boolean;
  /** A page is over the round. */
  covered: boolean;
}): HoleInOneState {
  const active = useAppActive();
  // Those already in the game on mount (a relaunch) are never played.
  const [seen] = useState(() => {
    const set = new Set<string>();
    unseenHolesInOne(set, game.holesInOne);
    return set;
  });
  const [state, dispatch] = useReducer(moments, undefined, emptyMoments);
  const [step, setStep] = useState<{ id: number; step: MomentStep } | null>(null);
  const [dropped, setDropped] = useState<number | null>(null);

  const [lastGame, setLastGame] = useState(game);
  const [atOnce, setAtOnce] = useState(false);
  if (lastGame !== game) {
    setLastGame(game);
    setAtOnce(finishedAtOnce(lastGame, game));
  }

  useEffect(() => {
    if (covered) dispatch({ type: 'covered' });
  }, [covered]);

  const cannot = skipped || covered || !active || atOnce;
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

  // Held in the very render it arrives in, before the effect queues it: otherwise the dial starts
  // rolling the balls on and has to roll them back.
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
