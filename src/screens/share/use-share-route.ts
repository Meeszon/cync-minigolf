import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { keepSharePhoto, useSharePhoto } from '@/navigation/share-photo';
import { useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';

import type { ShareScreenProps } from './share-screen';
import { shareView } from './share-view';

export function useShareRoute(): RouteState<ShareScreenProps> {
  const glide = useGlideScreen();
  const { venue } = useTheme();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const you = useRound((s) => s.claimedBall);
  const photo = useSharePhoto();
  const [now] = useState(() => new Date());
  const view = useMemo(
    () => (round && game ? shareView(game, round, you, venue, now) : null),
    [game, now, round, venue, you],
  );
  const onClose = useCallback(() => glide.go(-1, () => router.back()), [glide]);

  if (outOfRound(status)) return { kind: 'back' };
  if (!view) return { kind: 'loading' };
  return { kind: 'ready', glide, props: { view, photo, onPhoto: keepSharePhoto, onClose } };
}
