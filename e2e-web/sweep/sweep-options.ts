import path from 'node:path';

import { FAKE_DATA_NAMES, type FakeDataName } from '../../src/backend/fake-data/types';
import { VENUE_CODES } from '../join-code';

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

const [data] = listFrom(process.env.SWEEP_DATA, [...FAKE_DATA_NAMES]);
export const SWEEP_DATA = data as FakeDataName;

const SWEEP_OUTPUT = path.resolve(__dirname, '../../sweep-output');
export const OUTPUT_DIR =
  SWEEP_DATA === 'demo' ? SWEEP_OUTPUT : path.join(SWEEP_OUTPUT, SWEEP_DATA);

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
