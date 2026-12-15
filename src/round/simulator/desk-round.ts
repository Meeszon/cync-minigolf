// Reads the desk round from the build settings.

import { AUTOPLAY_SPEEDS, type DeskRound } from './types';

export const DESK_ROUND_DEFAULTS = { joinCode: '1234', ballCount: 4, speed: 1 } as const;

/** Build settings as text (`EXPO_PUBLIC_SIM_*`); one unset or invalid takes its default. */
interface DeskRoundSettings {
  joinCode?: string;
  speed?: string;
  seed?: string;
}

export function deskRoundFrom(settings: DeskRoundSettings): DeskRound {
  const joinCode = settings.joinCode?.trim() ?? '';
  const speed = Number(settings.speed);
  const seed = Number(settings.seed);
  return {
    joinCode: /^\d{4}$/.test(joinCode) ? joinCode : DESK_ROUND_DEFAULTS.joinCode,
    ballCount: DESK_ROUND_DEFAULTS.ballCount,
    speed: AUTOPLAY_SPEEDS.find((s) => s === speed) ?? DESK_ROUND_DEFAULTS.speed,
    ...(settings.seed?.trim() && Number.isInteger(seed) ? { seed } : {}),
  };
}
