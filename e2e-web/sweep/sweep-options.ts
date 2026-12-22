import path from 'node:path';

import { VENUE_CODES } from '../join-code';

export const OUTPUT_DIR = path.resolve(__dirname, '../../sweep-output');

const SIZES = ['375x667', '375x812', '393x852', '430x932', '412x915'];

const listFrom = (value: string | undefined, all: string[]) => {
  const picked = value
    ?.split(',')
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  if (!picked?.length) return all;
  const unknown = picked.filter((v) => !all.includes(v));
  if (unknown.length) throw new Error(`Unknown: ${unknown.join(', ')} (known: ${all.join(', ')})`);
  return picked;
};

export const sweepSizes = () =>
  listFrom(process.env.SWEEP_SIZES, SIZES).map((size) => {
    const [width, height] = size.split('x').map(Number);
    return { name: size, width, height };
  });

export const sweepVenues = () =>
  listFrom(process.env.SWEEP_VENUES ?? 'par,tapins', Object.keys(VENUE_CODES)).map((venue) => ({
    venue,
    code: VENUE_CODES[venue as keyof typeof VENUE_CODES],
  }));

const screenFilter = process.env.SWEEP_SCREENS?.split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const sweepsEveryScreen = () => !screenFilter?.length;

export const wantsScreen = (name: string) =>
  !screenFilter?.length || screenFilter.some((part) => name.includes(part));

export const sweepDir = (size: string, venue: string) => path.join(OUTPUT_DIR, size, venue);
