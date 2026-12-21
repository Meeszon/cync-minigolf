import { router } from 'expo-router';
import { Keyboard } from 'react-native';

import { startNewVisit } from '@/navigation/new-visit';
import { closeOrder } from '@/navigation/order-page';
import { setToResultsNow } from '@/navigation/round-page';
import { roundStore } from '@/round/app-round';
import type { VenueId } from '@/venue/types';
import { useVenueStore } from '@/venue/venue-store';

import { sense } from '../dev-actions';
import { simulatorControls } from '../fake-controls';
import {
  consoleKeys,
  skipToRoundPlan,
  type ConsoleKey,
  type PhoneState,
  type StandKey,
} from './console-keys';
import { takeSeat } from './take-seat';

export const DEMO_SPEED = 4;

// So the round screen is up before the round ends under it.
const ON_ROUND_MS = 400;
const BACK_MS = 500;
// So Join has put the pick screens under the round first.
const PICK_MS = 700;

const store = () => roundStore.getState();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function phoneState(): PhoneState {
  const { joinStatus, joinCode, round, game, events, enteredRound, rules } = store();
  return {
    joinStatus,
    joinCode,
    round,
    game,
    events,
    enteredRound,
    strokeCap: rules.strokeCap,
    autoplay: simulatorControls.getStatus()?.playing ?? false,
  };
}

let busy = false;

interface KeyContext {
  code: string | null;
  venue: VenueId | null;
}

export async function pressKey(
  key: ConsoleKey | StandKey,
  pathname: () => string,
  { code, venue }: KeyContext,
) {
  if (key === 'nextVisitor') return nextVisitor(venue);
  if (busy) return;
  busy = true;
  try {
    if (key === 'skipToRound') await skipToRound(code, pathname);
    else await roundKey(key, pathname);
  } finally {
    busy = false;
  }
}

async function roundKey(key: ConsoleKey, pathname: () => string) {
  const keys = consoleKeys(phoneState());
  if (!keys.enabled[key]) return;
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
      else simulatorControls.play(DEMO_SPEED);
      break;
    case 'finish':
      await finishRound(keys.finish === 'enterFirst', pathname);
      break;
    case 'ballsReturned':
      simulatorControls.endRound('ballsReturned');
      break;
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
  if (!(await takeSeat(roundStore))) return false;
  router.push('/round');
  return true;
}

async function nextVisitor(venue: VenueId | null) {
  await startNewVisit();
  if (venue) useVenueStore.getState().setVenueId(venue);
  simulatorControls.reset();
}

async function skipToRound(code: string | null, pathname: () => string) {
  const plan = skipToRoundPlan(phoneState(), code);
  if (plan === 'none' || !code) return;
  closeOrder();
  Keyboard.dismiss();
  if (plan === 'join') {
    if (pathname() !== '/') {
      router.dismissTo('/');
      await wait(BACK_MS);
    }
    if ((await store().join(code)) !== 'joined') return;
    await wait(PICK_MS);
  }
  await enterRound();
}
