import type { GameState } from '@/domain';

import { liveStrokes } from '../turn-controls';

export interface Readout {
  hole: number | null;
  up: string | null;
  strokes: number;
  autoplay: boolean;
}

export function demoReadout(game: GameState | null, autoplay: boolean): Readout {
  if (!game) return { hole: null, up: null, strokes: 0, autoplay };
  return {
    hole: game.currentHole,
    up: game.players.find((p) => p.ball === game.activeBall)?.name ?? null,
    strokes: liveStrokes(game),
    autoplay,
  };
}
