import { roundStore } from '@/round/app-round';

import { simulatorControls } from '../fake-controls';
import { linkToConsole } from './console-link';

jest.mock('@react-native-async-storage/async-storage', () => {
  const { memoryStorage } = jest.requireActual('@/round/storage');
  return memoryStorage();
});

class FakeSocket {
  static readonly OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onclose?: () => void;
  send = jest.fn();

  constructor() {
    FakeSocket.all.push(this);
  }

  connect() {
    this.readyState = FakeSocket.OPEN;
    this.onopen?.();
  }

  hear(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }

  close() {
    this.readyState = 3;
    this.onclose?.();
  }
}

const realWebSocket = globalThis.WebSocket;

beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.all = [];
  globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
});

afterEach(() => {
  jest.useRealTimers();
  globalThis.WebSocket = realWebSocket;
});

it('waits for a silent console with autoplay off, reconnects, and its Autoplay button still works', async () => {
  const round = simulatorControls.startRound({ ballCount: 2 });
  await roundStore.getState().join(round.joinCode);
  const unlink = linkToConsole('laptop:8090', () => '/round');
  const [first] = FakeSocket.all;
  first.connect();
  first.hear({ type: 'beat' });
  const before = roundStore.getState().events.length;

  await jest.advanceTimersByTimeAsync(60_000);
  expect(simulatorControls.getStatus()?.playing).toBe(false);
  expect(roundStore.getState().events).toHaveLength(before);
  expect(FakeSocket.all).toHaveLength(2);

  const [, second] = FakeSocket.all;
  second.connect();
  second.hear({ type: 'key', key: 'autoplay' });
  await jest.advanceTimersByTimeAsync(0);
  expect(simulatorControls.getStatus()?.playing).toBe(true);

  simulatorControls.pause();
  unlink();
});
