import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { haptics } from '@/components/motion/haptics';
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
  hole: number;
  draft: FixDraft;
  /** Opened from Scores: the hole view glides in whole, so its parts swap without motion. */
  instant: boolean;
}

export interface FixScore {
  open: boolean;
  instant: boolean;
  view: FixView;
  /** Opens on the hole being played, with nothing changed. */
  start: (fromScores: boolean) => void;
  cancel: () => void;
  done: () => void;
  step: (delta: -1 | 1) => void;
  bump: (ball: BallId, delta: -1 | 1) => void;
  undo: () => void;
}

/**
 * The draft lives only here until Done sends it; the scores come back as `scoreFixed` events.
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

  const start = useCallback((fromScores: boolean) => {
    const { game, round } = latest.current;
    setState({ open: true, hole: fixRange(game, round).last, draft: {}, instant: fromScores });
  }, []);

  const cancel = useCallback(() => setState((s) => ({ ...s, open: false, instant: false })), []);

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
