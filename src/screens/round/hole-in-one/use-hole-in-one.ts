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
  lastUnseen,
  missedPlays,
  momentContent,
  momentKind,
  moments,
  momentsBusy,
  unseenHolesInOne,
  type MomentContent,
} from './hole-in-one-view';
import type { MomentKind } from './moment-plan';

export type MomentStep = 'ball' | 'coupon' | 'wait' | 'back' | 'ordered' | 'dropped' | 'passed';

export interface PlayingMoment {
  id: number;
  kind: MomentKind;
  content: MomentContent;
}

interface HoleInOneState {
  shownGame: GameState;
  moment: PlayingMoment | null;
  step: MomentStep | null;
  busy: boolean;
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

export function useHoleInOne({
  game,
  round,
  features,
  skipped,
  covered,
  catchingUp,
}: {
  game: GameState;
  round: Round;
  features: VenueFeatures;
  skipped: boolean;
  covered: boolean;
  catchingUp: boolean;
}): HoleInOneState {
  const active = useAppActive();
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

  const missing = skipped || covered || !active;
  const silent = catchingUp || atOnce;
  const { missed } = state;
  useEffect(() => {
    const fresh = unseenHolesInOne(seen, game.holesInOne);
    if (silent) {
      dispatch({ type: 'caughtUp' });
      return;
    }
    if (missing) {
      const last = fresh.at(-1);
      if (last) dispatch({ type: 'missed', hio: last });
      return;
    }
    if (missed) {
      const kind = missedPlays(game, missed) ? momentKind(game, missed, features) : null;
      dispatch({ type: 'back', kind });
    }
    if (fresh.length === 0) return;
    dispatch({
      type: 'found',
      found: fresh.map((hio) => ({ hio, kind: momentKind(game, hio, features) })),
    });
  }, [features, game, missed, missing, seen, silent]);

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

  // Held in the render it arrives in, before the effect queues it, or the dial rolls the balls on and back.
  const arriving = missing || silent ? null : firstUnseen(seen, game.holesInOne);
  const waiting = silent ? null : ((missing ? lastUnseen(seen, game.holesInOne) : null) ?? missed);
  const held =
    heldHoleInOne(state) ?? arriving ?? (waiting && missedPlays(game, waiting) ? waiting : null);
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
