import { roundStore } from '@/round/app-round';
import { backoffDelay } from '@/round/backoff';

import { simulatorControls } from '../fake-controls';
import { createDropDetector } from './drop-detector';
import { demoReadout } from './readout';

const BEAT_MS = 1000;
const CHECK_MS = 250;

function readoutMessage(): string {
  const playing = simulatorControls.getStatus()?.playing ?? false;
  return JSON.stringify({
    type: 'readout',
    readout: demoReadout(roundStore.getState().game, playing),
  });
}

function isBeat(data: unknown): boolean {
  try {
    return typeof data === 'string' && (JSON.parse(data) as { type?: unknown }).type === 'beat';
  } catch {
    return false;
  }
}

export function linkToConsole(address: string): () => void {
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
      send(true);
    };
    ws.onmessage = (event) => {
      if (isBeat(event.data)) detector.heard(Date.now());
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      socket = null;
      reconnect();
    };
  };

  const drop = () => {
    simulatorControls.play(1);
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

  return () => {
    clearInterval(beat);
    clearInterval(check);
    if (retry) clearTimeout(retry);
    stopRound();
    stopSimulator();
    const closing = socket;
    socket = null;
    closing?.close();
  };
}
