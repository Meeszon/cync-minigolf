import { roundStore } from '@/round/app-round';
import { backoffDelay } from '@/round/backoff';
import type { VenueId } from '@/venue/types';
import { venueIds } from '@/venue/venues';

import { simulatorControls } from '../fake-controls';
import { DEMO_SPEED, phoneState, pressKey } from './console-actions';
import {
  CONSOLE_KEYS,
  STAND_KEYS,
  canSkipToRound,
  consoleKeys,
  type ConsoleKey,
  type StandKey,
} from './console-keys';
import { createDropDetector } from './drop-detector';
import { onPhoneLog, takePhoneLogs } from './phone-console';
import { demoReadout } from './readout';

const BEAT_MS = 1000;
const CHECK_MS = 250;

function readoutMessage(): string {
  const phone = phoneState();
  return JSON.stringify({
    type: 'readout',
    readout: demoReadout(roundStore.getState().game, phone.autoplay),
    keys: { ...consoleKeys(phone).enabled, skipToRound: canSkipToRound(phone) },
  });
}

type Heard =
  | { type: 'beat' }
  | { type: 'key'; key: ConsoleKey | StandKey; code: string | null; venue: VenueId | null }
  | null;

const KEYS = [...CONSOLE_KEYS, ...STAND_KEYS];

function heard(data: unknown): Heard {
  if (typeof data !== 'string') return null;
  try {
    const message = JSON.parse(data) as {
      type?: unknown;
      key?: unknown;
      code?: unknown;
      venue?: unknown;
    };
    if (message.type === 'beat') return { type: 'beat' };
    const key = KEYS.find((k) => k === message.key);
    const code = typeof message.code === 'string' ? message.code : null;
    const venue = venueIds.find((id) => id === message.venue) ?? null;
    return message.type === 'key' && key ? { type: 'key', key, code, venue } : null;
  } catch {
    return null;
  }
}

export function linkToConsole(address: string, pathname: () => string): () => void {
  const detector = createDropDetector();
  let socket: WebSocket | null = null;
  let attempt = 0;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let lastSent = '';

  const send = (always: boolean) => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    const message = readoutMessage();
    if (!always && message === lastSent) return;
    socket.send(message);
    lastSent = message;
  };

  const sendLogs = () => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    const entries = takePhoneLogs();
    if (entries.length > 0) socket.send(JSON.stringify({ type: 'log', entries }));
  };

  const reconnect = () => {
    if (retry) return;
    attempt += 1;
    retry = setTimeout(open, backoffDelay(attempt));
  };

  const open = () => {
    retry = null;
    const ws = new WebSocket(`ws://${address}/link?role=phone`);
    socket = ws;
    ws.onopen = () => {
      attempt = 0;
      sendLogs();
      send(true);
    };
    ws.onmessage = (event) => {
      const message = heard(event.data);
      if (!message) return;
      detector.heard(Date.now());
      if (message.type === 'key') void pressKey(message.key, pathname, message);
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      socket = null;
      reconnect();
    };
  };

  const drop = () => {
    simulatorControls.play(DEMO_SPEED);
    // A socket on a dropped network can stay open for minutes without a close.
    const stale = socket;
    socket = null;
    stale?.close();
    reconnect();
  };

  open();
  const beat = setInterval(() => send(true), BEAT_MS);
  const check = setInterval(() => {
    if (detector.dropped(Date.now())) drop();
  }, CHECK_MS);
  const stopRound = roundStore.subscribe(() => send(false));
  const stopSimulator = simulatorControls.subscribeStatus(() => send(false));
  const stopLogs = onPhoneLog(sendLogs);

  return () => {
    clearInterval(beat);
    clearInterval(check);
    if (retry) clearTimeout(retry);
    stopRound();
    stopSimulator();
    stopLogs();
    const closing = socket;
    socket = null;
    closing?.close();
  };
}
