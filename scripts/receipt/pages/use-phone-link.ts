import { useCallback, useEffect, useRef, useState } from 'react';

import type { ConsoleKey, StandKey } from '../../../src/dev/demo/console-keys';
import type { Readout } from '../../../src/dev/demo/readout';

export type Key = ConsoleKey | StandKey;

export interface ReceiptPick {
  venue: string;
  players: number;
}

const SILENCE_MS = 3000;
const BEAT_MS = 1000;
const CHECK_MS = 250;

interface FromPhone {
  type?: string;
  readout: Readout;
  keys?: Partial<Record<Key, boolean>>;
}

export function usePhoneLink(linkPath: string) {
  const socketRef = useRef<WebSocket | null>(null);
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [phone, setPhone] = useState<FromPhone | null>(null);

  useEffect(() => {
    let lastPhoneAt = -Infinity;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const socket = new WebSocket(`ws://${location.host}${linkPath}?role=console`);
      socketRef.current = socket;
      socket.onopen = () => setOpen(true);
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as FromPhone;
          if (message.type !== 'readout') return;
          lastPhoneAt = Date.now();
          setPhone(message);
          setConnected(true);
        } catch {
          return;
        }
      };
      socket.onclose = () => {
        if (socketRef.current !== socket) return;
        setOpen(false);
        retry = setTimeout(connect, BEAT_MS);
      };
    };

    connect();
    const beat = setInterval(() => {
      const socket = socketRef.current;
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'beat' }));
    }, BEAT_MS);
    const check = setInterval(() => setConnected(Date.now() - lastPhoneAt < SILENCE_MS), CHECK_MS);

    return () => {
      clearInterval(beat);
      clearInterval(check);
      clearTimeout(retry);
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
    };
  }, [linkPath]);

  const send = useCallback((key: Key, pick?: ReceiptPick) => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'key', key, ...pick }));
  }, []);

  const can = (key: Key) =>
    key === 'nextVisitor' ? open : connected && phone?.keys?.[key] === true;

  return { connected, readout: phone?.readout ?? null, can, send };
}
