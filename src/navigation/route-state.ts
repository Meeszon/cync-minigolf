import type { Key } from 'react';

import type { GlideScreen } from '@/components/motion';
import type { JoinStatus } from '@/round';

/** What a route shows: its screen with these props, under this glide; a new `key` remounts it. */
export type Ready<P> = { kind: 'ready'; glide: GlideScreen; props: P; key?: Key };

/** A round page goes back to Join once the round is gone, and waits while it loads. */
export type RouteState<P> = { kind: 'back' } | { kind: 'loading' } | Ready<P>;

/** No round to show: none joined, or the code was wrong. */
export function outOfRound(status: JoinStatus): boolean {
  return status === 'idle' || status === 'wrongCode';
}
