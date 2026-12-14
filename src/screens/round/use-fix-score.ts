import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { haptics } from '@/components/motion/haptics';
import type { BallId, GameState, Round } from '@/domain';

import {
  bumpDraft,
  clampHole,
  fixesToSend,
  fixRange,
  fixView,
  restoreBall,
  type FixDraft,
  type FixView,
  type ScoreFix,
} from './fix-view';

interface FixState {
  open: boolean;
  hole: number;
  draft: FixDraft;
  instant: boolean;
}

export interface FixScore {
  open: boolean;
  /** Opened from Scores: the hole view glides in whole, its parts swap without motion. */
  instant: boolean;
  /** `view.hole` is the centred hole. */
  view: FixView;
  /** Opens on `hole`, by default the hole being played, with nothing changed. */
  start: (options?: { hole?: number; fromScores?: boolean }) => void;
  /** Closes and sends the draft. */
  done: () => void;
  /** Closes and sends nothing. */
  cancel: () => void;
  goTo: (hole: number) => void;
  bump: (ball: BallId, delta: -1 | 1) => void;
  /** Drops that ball's draft on the centred hole. */
  restore: (ball: BallId) => void;
}

/**
 * The draft lives only here until the picker closes; the scores come back as `scoreFixed` events.
 * Closing keeps the draft until the next open, so the steppers fading out hold their numbers.
 */
export function useFixScore(options: {
  game: GameState;
  round: Round;
  cap: number;
  onFix: (fix: ScoreFix) => Promise<{ ok: boolean }>;
  onFailed: () => void;
}): FixScore {
  const { game, round, cap, onFix, onFailed } = options;
  const [state, setState] = useState<FixState>({ open: false, hole: 1, draft: {}, instant: false });
  // Read when the callbacks run, so they stay the same functions from render to render.
  const latest = useRef({ game, round, cap, onFix, onFailed, state });
  useLayoutEffect(() => {
    latest.current = { game, round, cap, onFix, onFailed, state };
  });

  const view = useMemo(
    () => fixView(game, round, { hole: state.hole, draft: state.draft, cap }),
    [cap, game, round, state.draft, state.hole],
  );
  const viewHole = view.hole;

  const start = useCallback((options?: { hole?: number; fromScores?: boolean }) => {
    const { game, round } = latest.current;
    const range = fixRange(game, round);
    setState({
      open: true,
      hole: clampHole(options?.hole ?? range.last, range),
      draft: {},
      instant: options?.fromScores ?? false,
    });
  }, []);

  const done = useCallback(() => {
    const { game, cap, onFix, onFailed, state: s } = latest.current;
    if (!s.open) return;
    setState({ ...s, open: false, instant: false });
    const fixes = fixesToSend(game, s.draft, cap);
    if (fixes.length === 0) return;
    const sent = fixes.map((fix) =>
      onFix(fix).then(
        (result) => {
          if (!result.ok) onFailed();
          return result.ok;
        },
        () => {
          onFailed();
          return false;
        },
      ),
    );
    // One tap once the whole save has landed; a failure has its toast instead.
    void Promise.all(sent).then((oks) => {
      if (oks.every(Boolean)) haptics.tap();
    });
  }, []);

  const cancel = useCallback(
    () => setState((s) => (s.open ? { ...s, open: false, instant: false } : s)),
    [],
  );

  const goTo = useCallback((hole: number) => {
    const { game, round } = latest.current;
    const to = clampHole(hole, fixRange(game, round));
    setState((s) => (s.hole === to ? s : { ...s, hole: to }));
  }, []);

  const bump = useCallback(
    (ball: BallId, delta: -1 | 1) => {
      const { game, cap } = latest.current;
      setState((s) => {
        const draft = bumpDraft(game, s.draft, { ball, hole: viewHole, delta, cap });
        return draft === s.draft ? s : { ...s, draft };
      });
    },
    [viewHole],
  );

  const restore = useCallback(
    (ball: BallId) =>
      setState((s) => {
        const draft = restoreBall(s.draft, ball, viewHole);
        return draft === s.draft ? s : { ...s, draft };
      }),
    [viewHole],
  );

  return {
    open: state.open,
    instant: state.instant,
    view,
    start,
    done,
    cancel,
    goTo,
    bump,
    restore,
  };
}
