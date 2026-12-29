import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import Animated, { getAnimatedStyle } from 'react-native-reanimated';

import { PageSwipe } from '@/components/motion';
import { providersFor } from '@/testing/providers';

import { useHeroCarry } from './use-hero-carry';

const TRIP = 0.6;

function Ball({ tripSeconds }: { tripSeconds: number | null }) {
  return (
    <Animated.View style={useHeroCarry(tripSeconds)}>
      <Text>Ball</Text>
    </Animated.View>
  );
}

const styleOf = getAnimatedStyle as unknown as (view: unknown) => {
  opacity: number;
  transform: { translateX: number }[];
};
const ball = () => styleOf(screen.getByText('Ball').parent);
const offset = () => ball().transform[0].translateX;
const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

describe('useHeroCarry', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('leaves for its trip from where the swipe has it, without a jump', async () => {
    const page = (step: number, tripSeconds: number | null) => (
      <PageSwipe top={0} step={step} onLeft={jest.fn()}>
        <Ball tripSeconds={tripSeconds} />
      </PageSwipe>
    );
    const { rerender } = await render(page(1, null), { wrapper: providersFor() });
    await act(async () => {
      fireGestureHandler(getByGestureTestId('page-swipe'), [
        { state: State.BEGAN, translationX: 0 },
        { state: State.ACTIVE, translationX: 0 },
        { translationX: 300 },
        { state: State.END, translationX: 300, velocityX: 0 },
      ] as never);
    });
    await wait(20);
    const letGo = offset();
    expect(letGo).toBeGreaterThanOrEqual(300);
    await rerender(page(0, TRIP));
    await wait(20);
    expect(Math.abs(offset() - letGo)).toBeLessThan(10);
    let last = offset();
    for (let ms = 0; ms < TRIP * 1000; ms += 50) {
      await wait(50);
      expect(offset()).toBeLessThanOrEqual(last);
      last = offset();
    }
    await wait(50);
    expect(offset()).toBe(0);
    expect(ball().opacity).toBe(1);
  });
});
