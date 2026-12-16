import { useEffect, useRef, useState } from 'react';

import { t } from '@/copy';
import { announce } from '@/components/announce';
import type { GameState } from '@/domain';

import { connectionNote } from './round-layout';

export function useCatchingUp(reconnecting: boolean, game: GameState): boolean {
  const [last, setLast] = useState<{ reconnecting: boolean; caughtUp: GameState | null }>({
    reconnecting,
    caughtUp: null,
  });
  if (last.reconnecting !== reconnecting) {
    setLast({ reconnecting, caughtUp: reconnecting ? null : game });
  }
  return reconnecting || last.caughtUp === game;
}

export function useReconnectingNote(reconnecting: boolean): boolean {
  const [shown, setShown] = useState(false);
  if (shown && !reconnecting) setShown(false);

  useEffect(() => {
    if (!reconnecting) return;
    const timer = setTimeout(() => setShown(true), connectionNote.graceMs);
    return () => clearTimeout(timer);
  }, [reconnecting]);

  const said = useRef(false);
  useEffect(() => {
    if (shown === said.current) return;
    said.current = shown;
    announce(shown ? t().connection.reconnectingSaid : t().connection.backOnline);
  }, [shown]);

  return shown;
}
