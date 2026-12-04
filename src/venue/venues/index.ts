import type { Venue, VenueId } from '../types';
import { cync } from './cync';
import { par } from './par';
import { tapins } from './tapins';

export const venues: Readonly<Record<VenueId, Venue>> = { cync, par, tapins };

/** In the order the venue switch shows them. */
export const venueIds: readonly VenueId[] = ['cync', 'par', 'tapins'];

/** The venue the app starts on. Per-venue builds will set this (plan: one app per venue). */
export const DEFAULT_VENUE_ID: VenueId = 'cync';
