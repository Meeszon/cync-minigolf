import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { openJoinLink } from '@/navigation/join-link';
import { roundStore } from '@/round/app-round';

import { joinCodeFromQr } from './join-code';

export function useJoinLinkRoute() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  useEffect(() => {
    const found = code ? joinCodeFromQr(code) : null;
    const { joinStatus, joinCode } = roundStore.getState();
    const inThisRound = joinStatus === 'joined' && joinCode === found;
    if (found !== null && !inThisRound) openJoinLink(found);
    if (inThisRound && router.canGoBack()) router.back();
    else if (router.canGoBack()) router.dismissTo('/');
    else router.replace('/');
  }, [code]);
}
