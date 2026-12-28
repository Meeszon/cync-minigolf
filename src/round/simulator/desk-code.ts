import type { VenueId } from '@/venue/types';

import type { DeskRound } from './types';

const VENUE_DIGITS: Readonly<Record<string, VenueId>> = {
  '1': 'cync',
  '2': 'par',
  '3': 'tapins',
  '4': 'sandvalley',
};

const PLAYER_COUNTS = 5;
const FEWEST_PLAYERS = 2;

const checkDigit = (firstThree: string) =>
  String([...firstThree].reduce((sum, digit) => sum + Number(digit), 0) % 10);

export const deskCodeFrom = (firstThree: string) => firstThree + checkDigit(firstThree);

export const hasDayPass = (venue: VenueId) => venue === 'par';

export const venueOfCode = (code: string): VenueId | null => VENUE_DIGITS[code[0]] ?? null;

export const playersOfCode = (code: string) =>
  FEWEST_PLAYERS + (Number(code.slice(1, 3)) % PLAYER_COUNTS);

export const deskBalls = (code: string, desk: DeskRound) =>
  code === desk.joinCode ? desk.ballCount : playersOfCode(code);

export const isDeskCode = (code: string, desk: string) =>
  venueOfCode(code) !== null &&
  (code === desk || (/^\d{4}$/.test(code) && code[3] === checkDigit(code.slice(0, 3))));
