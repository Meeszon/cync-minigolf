import type { Key } from 'react';

import type { GlideScreen } from '@/components/motion';
import type { JoinStatus } from '@/round';

export type Ready<P> = { kind: 'ready'; glide: GlideScreen; props: P; key?: Key };

export type RouteState<P> = { kind: 'back' } | { kind: 'loading' } | Ready<P>;

export function outOfRound(status: JoinStatus): boolean {
  return status === 'idle' || status === 'wrongCode';
}
