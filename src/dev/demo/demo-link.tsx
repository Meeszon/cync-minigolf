import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLinkingURL } from 'expo-linking';
import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { consoleAddress, consoleFromUrl } from './console-address';
import { linkToConsole } from './console-link';
import { keepLastVenue } from './demo-venue';
import { metroHost } from './metro-host';

const KEY = 'demo.console';

function useConsoleAddress(): string | null {
  const linked = consoleFromUrl(useLinkingURL());
  const [remembered, setRemembered] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(
      (saved) => setRemembered((now) => (now === undefined ? saved : now)),
      () => setRemembered((now) => (now === undefined ? null : now)),
    );
  }, []);

  if (linked && linked !== remembered) setRemembered(linked);

  useEffect(() => {
    if (linked) void AsyncStorage.setItem(KEY, linked).catch(() => undefined);
  }, [linked]);

  if (remembered === undefined) return null;
  return consoleAddress({ linked, remembered, metroHost: metroHost() });
}

export function DemoLink() {
  const address = useConsoleAddress();
  const pathname = usePathname();
  const where = useRef(pathname);
  useEffect(() => {
    where.current = pathname;
  }, [pathname]);
  useEffect(() => (address ? linkToConsole(address, () => where.current) : undefined), [address]);
  useEffect(() => keepLastVenue(), []);
  return null;
}
