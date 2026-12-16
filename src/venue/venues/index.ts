import type { Venue, VenueId } from '../types';
import { cync } from './cync';
import { par } from './par';
import { sandvalley } from './sandvalley';
import { tapins } from './tapins';

export const venues: Readonly<Record<VenueId, Venue>> = { cync, par, tapins, sandvalley };

/** In the order the venue switch shows them. */
export const venueIds: readonly VenueId[] = ['cync', 'par', 'tapins', 'sandvalley'];

/** Per-venue builds will set this (one app per venue). */
export const DEFAULT_VENUE_ID: VenueId = 'par';
