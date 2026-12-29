import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { getAnimatedStyle } from 'react-native-reanimated';

import { providersFor } from '@/testing/providers';

import { PageSwipe } from './page-swipe';
import { SwipedStep } from './swiped-step';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const styleOf = getAnimatedStyle as unknown as (view: unknown) => {
  transform: { translateX: number }[];
};
const placeOf = (text: string) => styleOf(screen.getByText(text).parent).transform[0].translateX;
const place = () => placeOf('Page');

async function swipe(translationX: number, end: number = State.END) {
  await act(async () => {
    fireGestureHandler(getByGestureTestId('page-swipe'), [
      { state: State.BEGAN, translationX: 0 },
      { state: State.ACTIVE, translationX: 0 },
      { translationX },
      { state: end, translationX, velocityX: 0 },
    ] as never);
  });
}

async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function setup(props: Partial<Parameters<typeof PageSwipe>[0]> = {}) {
  const onLeft = jest.fn();
  const page = (more = {}) => (
    <PageSwipe top={0} onLeft={onLeft} {...props} {...more}>
      <Text>Page</Text>
    </PageSwipe>
  );
  const { rerender } = await render(page(), { wrapper: providersFor() });
  return { onLeft, show: (shown: boolean) => rerender(page({ shown })) };
}

describe('PageSwipe', () => {
  it('opens the page beside it, and is back in place when shown again', async () => {
    const { onLeft, show } = await setup();
    await swipe(300);
    await wait(20);
    expect(onLeft).toHaveBeenCalledTimes(1);
    await show(false);
    await wait(1000);
    expect(place()).toBe(300);
    await show(true);
    await wait(50);
    expect(place()).toBe(0);
  });

  it('comes back when the way on is refused', async () => {
    const { onLeft } = await setup();
    await swipe(300);
    await wait(2000);
    expect(onLeft).toHaveBeenCalledTimes(1);
    expect(place()).toBeCloseTo(0);
  });

  it.each([
    ['a cancelled swipe', 300, State.CANCELLED],
    ['no page on that side', -300, State.END],
  ])('comes back after %s', async (_, x, end) => {
    const { onLeft } = await setup();
    await swipe(x, end);
    await wait(20);
    expect(place()).not.toBeCloseTo(0);
    await wait(2000);
    expect(onLeft).not.toHaveBeenCalled();
    expect(place()).toBeCloseTo(0);
  });
});

describe('PageSwipe on a step of a page', () => {
  async function steps() {
    const onLeft = jest.fn();
    const page = (step: number) => (
      <PageSwipe top={0} step={step} onLeft={onLeft}>
        <SwipedStep step={1}>
          <Text>First</Text>
        </SwipedStep>
        <SwipedStep step={2}>
          <Text>Second</Text>
        </SwipedStep>
        <Text>Button</Text>
      </PageSwipe>
    );
    const { rerender } = await render(page(2), { wrapper: providersFor() });
    return { onLeft, goTo: (step: number) => rerender(page(step)) };
  }

  async function neverBackWhileItLeaves(from: number) {
    let last = from;
    for (let ms = 0; ms < 180; ms += 20) {
      await wait(20);
      expect(placeOf('Second')).toBeGreaterThanOrEqual(last);
      last = placeOf('Second');
    }
    expect(last).toBeGreaterThan(from);
    await wait(100);
    expect(placeOf('Second')).toBe(0);
  }

  it('moves only the old step, on out from the finger, and never back', async () => {
    const { onLeft, goTo } = await steps();
    onLeft.mockImplementation(() => void goTo(1));
    await swipe(300);
    await wait(1);
    expect(onLeft).toHaveBeenCalledTimes(1);
    await neverBackWhileItLeaves(300);
    expect(placeOf('First')).toBe(0);
    expect(placeOf('Button')).toBe(0);
  });

  it('brings the step back when the way back is refused', async () => {
    const { onLeft } = await steps();
    await swipe(300);
    await wait(2000);
    expect(onLeft).toHaveBeenCalledTimes(1);
    expect(placeOf('Second')).toBeCloseTo(0);
  });

  it('goes on out when the back button takes the step from the finger', async () => {
    const { goTo } = await steps();
    await act(async () => {
      fireGestureHandler(getByGestureTestId('page-swipe'), [
        { state: State.BEGAN, translationX: 0 },
        { state: State.ACTIVE, translationX: 0 },
        { translationX: 60 },
        { state: State.CANCELLED, translationX: 60, velocityX: 0 },
      ] as never);
    });
    await goTo(1);
    await neverBackWhileItLeaves(55);
  });
});
