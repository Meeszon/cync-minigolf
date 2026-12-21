import { router } from 'expo-router';
import { Keyboard } from 'react-native';

import { closeOrder } from '@/navigation/order-page';
import { setToResultsNow } from '@/navigation/round-page';
import { roundStore } from '@/round/app-round';

import { sense } from '../dev-actions';
import { simulatorControls } from '../fake-controls';
import { seatToTake } from '../strip-plan';
import { consoleKeys, type ConsoleKey, type PhoneState } from './console-keys';

// So the round screen is up before the round ends under it.
const ON_ROUND_MS = 400;

const store = () => roundStore.getState();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function phoneState(): PhoneState {
  const { joinStatus, round, game, events, enteredRound, rules } = store();
  return {
    joinStatus,
    round,
    game,
    events,
    enteredRound,
    strokeCap: rules.strokeCap,
    autoplay: simulatorControls.getStatus()?.playing ?? false,
  };
}

let busy = false;

export async function pressKey(key: ConsoleKey, pathname: () => string) {
  const keys = consoleKeys(phoneState());
  if (busy || !keys.enabled[key]) return;
  busy = true;
  try {
    switch (key) {
      case 'tee':
      case 'stroke':
      case 'holed':
        sense(keys.events[key]);
        break;
      case 'undo':
        await undoLast();
        break;
      case 'autoplay':
        if (phoneState().autoplay) simulatorControls.pause();
        else simulatorControls.play(1);
        break;
      case 'finish':
        await finishRound(keys.finish === 'enterFirst', pathname);
        break;
      case 'ballsReturned':
        simulatorControls.endRound('ballsReturned');
        break;
    }
  } finally {
    busy = false;
  }
}

async function undoLast() {
  if (!simulatorControls.undoLastSensed()) return;
  const code = simulatorControls.getStatus()?.joinCode;
  if (code && store().joinStatus === 'joined') await store().join(code);
}

async function finishRound(enterFirst: boolean, pathname: () => string) {
  closeOrder();
  Keyboard.dismiss();
  if (enterFirst) {
    if (!(await enterRound())) return;
    await wait(ON_ROUND_MS);
  } else if (pathname() !== '/round') {
    router.dismissTo('/round');
  }
  if (simulatorControls.playToEnd()) setToResultsNow(true);
}

async function enterRound(): Promise<boolean> {
  const { game, claimedBall } = store();
  const ball = game && seatToTake(game.players, claimedBall);
  if (!ball) return false;
  if (!claimedBall && !(await store().claimBall(ball)).ok) return false;
  await store().setEnteredRound(true);
  router.push('/round');
  return true;
}
