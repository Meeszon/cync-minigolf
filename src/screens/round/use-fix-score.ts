import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { BallId, GameState, Round } from '@/domain';

import {
  bumpDraft,
  fixesToSend,
  fixRange,
  fixView,
  stepHole,
  undoHole,
  type FixDraft,
  type FixView,
  type ScoreFix,
} from './fix-view';

interface FixState {
  open: boolean;
  /** The hole being fixed (held to the range by the view). */
  hole: number;
  draft: FixDraft;
  /** Opened from Scores: the hole view's parts swap without motion (it glides in as a whole). */
  instant: boolean;
}

export interface FixScore {
  open: boolean;
  instant: boolean;
  view: FixView;
  /** The pen: opens on the hole being played, with nothing changed. */
  start: (fromScores: boolean) => void;
  /** ×: closes; nothing is sent. */
  cancel: () => void;
  /** ✓: closes and sends every changed score. */
  done: () => void;
  /** ‹ (−1) and ›. */
  step: (delta: -1 | 1) => void;
  /** − (−1) and + on a ball's score on the hole being fixed. */
  bump: (ball: BallId, delta: -1 | 1) => void;
  /** "Undo changes on hole N". */
  undo: () => void;
}

/**
 * Fix a score's state: open or not, the hole, and the scores changed with − and + (the draft).
 * The draft lives only here until Done sends it through the round service; the scores come back
 * as `scoreFixed` events, so what the screen shows afterwards is the game's. Closing keeps the
 * draft until the next open, so the steppers fading out hold the numbers they had.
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
  // What the callbacks read when they run, so they stay the same functions from render to render.
  const latest = useRef({ game, round, cap, onFix, onFailed, state });
  useLayoutEffect(() => {
    latest.current = { game, round, cap, onFix, onFailed, state };
  });

  const view = useMemo(
    () => fixView(game, round, { hole: state.hole, draft: state.draft, cap }),
    [cap, game, round, state.draft, state.hole],
  );
  const viewHole = view.hole;

  const start = useCallback((fromScores: boolean) => {
    const { game, round } = latest.current;
    setState({ open: true, hole: fixRange(game, round).last, draft: {}, instant: fromScores });
  }, []);

  const cancel = useCallback(() => setState((s) => ({ ...s, open: false, instant: false })), []);

  const done = useCallback(() => {
    const { game, cap, onFix, onFailed, state: s } = latest.current;
    if (!s.open) return;
    setState({ ...s, open: false, instant: false });
    // Each on its own; they come back as events, so the screen shows them from the game.
    for (const fix of fixesToSend(game, s.draft, cap)) {
      onFix(fix).then(
        (result) => {
          if (!result.ok) onFailed();
        },
        () => onFailed(),
      );
    }
  }, []);

  const step = useCallback(
    (delta: -1 | 1) => {
      const { game, round } = latest.current;
      setState((s) => ({ ...s, hole: stepHole(viewHole, delta, fixRange(game, round)) }));
    },
    [viewHole],
  );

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

  const undo = useCallback(
    () => setState((s) => ({ ...s, draft: undoHole(s.draft, viewHole) })),
    [viewHole],
  );

  return { open: state.open, instant: state.instant, view, start, cancel, done, step, bump, undo };
}
