import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { openJoinLink } from '@/navigation/join-link';
import { roundStore } from '@/round/app-round';

import { joinCodeFromQr } from './join-code';
import type { JoinLinkScreenProps } from './join-link-screen';
import { appClipLink, showsLanding } from './join-link-view';
import { linkDevice } from './link-device';

type JoinLinkRoute = { kind: 'away' } | { kind: 'landing'; props: JoinLinkScreenProps };

const inThisRound = (code: string | null) => {
  const { joinStatus, joinCode } = roundStore.getState();
  return joinStatus === 'joined' && joinCode === code;
};

export function useJoinLinkRoute(): JoinLinkRoute {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const navigation = useNavigation();
  const found = code ? joinCodeFromQr(code) : null;
  const [device] = useState(linkDevice);
  const landing = useMemo(
    () => showsLanding({ appleWeb: device.appleWeb, code: found, inThisRound: inThisRound(found) }),
    [device.appleWeb, found],
  );

  const toJoin = useCallback(() => {
    const joined = inThisRound(found);
    if (found !== null && !joined) openJoinLink(found);
    // router.canGoBack() is false until the navigator is ready, as on a cold start from the link.
    const canGoBack = navigation.canGoBack();
    if (joined && canGoBack) router.back();
    else if (canGoBack) router.dismissTo('/');
    else router.replace('/');
  }, [found, navigation]);

  useEffect(() => {
    if (!landing) toJoin();
  }, [landing, toJoin]);

  if (!landing || found === null || device.page === null) return { kind: 'away' };
  return {
    kind: 'landing',
    props: {
      code: found,
      appClipUrl: appClipLink({
        code: found,
        template: process.env.EXPO_PUBLIC_APP_CLIP_URL,
        dev: __DEV__,
        page: device.page,
      }),
      onBrowser: toJoin,
    },
  };
}
