import { act, renderHook } from '@testing-library/react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import { useStepHold } from './use-step-hold';
import { useStepSwipe } from './use-step-swipe';

async function setup() {
  const turn = jest.fn();
  const { result } = await renderHook(() => {
    const hold = useStepHold(false);
    return { hold, ...useStepSwipe(hold, turn, true) };
  });
  const { hold } = result.current;
  const finger = () => createGestureController(result.current.swipe);
  return { turn, hold, finger, card: hold.drag[0] };
}

const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

describe('a finger on a step', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('takes the card along and leaves it there for the step change', async () => {
    const { turn, finger, card } = await setup();
    const pan = finger();
    await act(async () => {
      pan.begin();
      pan.activate({ translationX: -12 });
      pan.update({ translationX: -112 });
    });
    expect(card.get()).toBe(-100);
    await act(async () => pan.end({ translationX: -112, velocityX: -50 }));
    await wait(100);
    expect(turn).toHaveBeenCalledWith(1);
    expect(card.get()).toBe(-100);
  });

  it.each(['end', 'cancel'] as const)('brings the card back on a short %s', async (how) => {
    const { turn, finger, card } = await setup();
    const pan = finger();
    await act(async () => {
      pan.begin();
      pan.activate({ translationX: 0 });
      pan.update({ translationX: -40 });
      pan[how]({ translationX: -40, velocityX: 0 });
    });
    await wait(1500);
    expect(card.get()).toBe(0);
    expect(turn).not.toHaveBeenCalled();
  });

  it('loses the card to a step change that starts meanwhile', async () => {
    const { turn, hold, finger, card } = await setup();
    const pan = finger();
    await act(async () => {
      pan.begin();
      pan.activate({ translationX: 0 });
      pan.update({ translationX: -40 });
      void hold.hold();
    });
    await wait(50);
    await act(async () => {
      pan.update({ translationX: -200 });
      pan.end({ translationX: -200, velocityX: -900 });
    });
    await wait(50);
    expect(card.get()).toBe(-40);
    expect(turn).not.toHaveBeenCalled();
  });

  it('asks for the next step without moving a card during a step change', async () => {
    const { turn, hold, finger, card } = await setup();
    void hold.hold();
    await wait(50);
    const pan = finger();
    await act(async () => {
      pan.begin();
      pan.activate({ translationX: 0 });
      pan.update({ translationX: -120 });
      pan.end({ translationX: -120, velocityX: 0 });
    });
    await wait(50);
    expect(card.get()).toBe(0);
    expect(turn).toHaveBeenCalledWith(1);
  });
});
