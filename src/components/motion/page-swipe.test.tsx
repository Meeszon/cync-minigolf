import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { getAnimatedStyle } from 'react-native-reanimated';

import { providersFor } from '@/testing/providers';

import { PageSwipe } from './page-swipe';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const styleOf = getAnimatedStyle as unknown as (view: unknown) => {
  transform: { translateX: number }[];
};
const place = () => styleOf(screen.getByText('Page').parent).transform[0].translateX;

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

  it('comes back at once when the way on stays on the page', async () => {
    const { onLeft } = await setup({ staysOnPage: true });
    await swipe(300);
    await wait(100);
    expect(onLeft).toHaveBeenCalledTimes(1);
    expect(place()).toBeLessThan(300);
    await wait(2000);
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
