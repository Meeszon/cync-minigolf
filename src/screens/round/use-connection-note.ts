import { useEffect, useRef, useState } from 'react';

import { t } from '@/copy';
import { announce } from '@/components/announce';
import type { GameState } from '@/domain';

import { connectionNote } from './round-layout';

/**
 * Reconnecting, and the game it catches up to: the round jumps there with no haptic or hole in one
 * moment for what was missed. Over once the game moves on from where it caught up.
 */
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

/**
 * Shown once reconnecting has lasted a moment, so a blip shows nothing; gone as soon as it is back.
 * VoiceOver hears each change once.
 */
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
