import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect } from 'react';

import { openJoinLink } from '@/navigation/join-link';
import { roundStore } from '@/round/app-round';

import { joinCodeFromQr } from './join-code';

export function useJoinLinkRoute() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const navigation = useNavigation();
  useEffect(() => {
    const found = code ? joinCodeFromQr(code) : null;
    const { joinStatus, joinCode } = roundStore.getState();
    const inThisRound = joinStatus === 'joined' && joinCode === found;
    if (found !== null && !inThisRound) openJoinLink(found);
    // router.canGoBack() is false until the navigator is ready, as on a cold start from the link.
    const canGoBack = navigation.canGoBack();
    if (inThisRound && canGoBack) router.back();
    else if (canGoBack) router.dismissTo('/');
    else router.replace('/');
  }, [code, navigation]);
}
