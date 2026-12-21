import type { GameState, Round, RoundEvent } from '@/domain';
import type { JoinStatus } from '@/round';
import type { SensorEvent } from '@/round/simulator';

import { turnControls } from '../turn-controls';

export const CONSOLE_KEYS = [
  'tee',
  'stroke',
  'holed',
  'undo',
  'autoplay',
  'finish',
  'ballsReturned',
] as const;

export type ConsoleKey = (typeof CONSOLE_KEYS)[number];

export type BallKey = 'tee' | 'stroke' | 'holed';

export type FinishPlan = 'none' | 'enterFirst' | 'now';

export interface PhoneState {
  joinStatus: JoinStatus;
  round: Round | null;
  game: GameState | null;
  events: readonly RoundEvent[];
  enteredRound: boolean;
  strokeCap: number;
  autoplay: boolean;
}

interface ConsoleKeys {
  enabled: Record<ConsoleKey, boolean>;
  events: Record<BallKey, SensorEvent[]>;
  finish: FinishPlan;
}

const SENSED: ReadonlySet<RoundEvent['type']> = new Set(['ballAtTee', 'stroke', 'ballHoled']);

export function consoleKeys(phone: PhoneState): ConsoleKeys {
  const { round, game, events, autoplay } = phone;
  const inRound = phone.joinStatus === 'joined' && round !== null && game !== null;
  const closed = events.some((e) => e.type === 'roundEnded');
  const over = !inRound || closed || game.status === 'ended';
  const manual = !autoplay && !over;
  const turn = turnControls(manual ? game : null, round, {
    simulated: true,
    ended: false,
    strokeCap: phone.strokeCap,
  });
  const finish: FinishPlan = over ? 'none' : phone.enteredRound ? 'now' : 'enterFirst';
  return {
    enabled: {
      tee: turn.events.tee.length > 0,
      stroke: turn.events.stroke.length > 0,
      holed: turn.events.holed.length > 0,
      undo: manual && events.some((e) => SENSED.has(e.type)),
      autoplay: autoplay || !over,
      finish: finish !== 'none',
      ballsReturned: inRound && !closed,
    },
    events: { tee: turn.events.tee, stroke: turn.events.stroke, holed: turn.events.holed },
    finish,
  };
}
