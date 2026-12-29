import { act, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';

import { providersFor } from '@/testing/providers';

import { Sheet } from './sheet';

const HEIGHT = 400;
const onClose = jest.fn();

function Host({ busy }: { busy: boolean }) {
  const [open, setOpen] = useState(true);
  const close = () => {
    onClose();
    if (!busy) setOpen(false);
  };
  return (
    <Sheet open={open} onClose={close} accessibilityLabel="Card">
      <Text>Inside</Text>
    </Sheet>
  );
}

const shift = () => {
  const { transform } = screen.getByLabelText('Card', { includeHiddenElements: true }).props
    .jestAnimatedStyle.value;
  return transform[0].translateY as number;
};
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

async function openAndPull(busy: boolean, pull: number, velocityY = 0) {
  await render(<Host busy={busy} />, { wrapper: providersFor() });
  const card = screen.getByLabelText('Card');
  await act(async () =>
    card.props.onLayout({ nativeEvent: { layout: { height: HEIGHT, width: 355, x: 0, y: 0 } } }),
  );
  await wait(700);
  const finger = createGestureController('sheet-drag');
  await act(async () => {
    finger.begin();
    finger.activate({ translationY: 0 });
    finger.update({ translationY: pull });
  });
  await wait(32);
  expect(shift()).toBeCloseTo(pull);
  await act(async () => finger.end({ translationY: pull, velocityY }));
}

describe('Sheet, pulled down', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    onClose.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('goes on down from where the finger let go, and asks to close once', async () => {
    await openAndPull(false, 250);
    let last = 250;
    for (let i = 0; i < 6; i++) {
      await wait(32);
      expect(shift()).toBeGreaterThanOrEqual(last - 0.01);
      last = shift();
    }
    await wait(1000);
    expect(shift()).toBeGreaterThanOrEqual(HEIGHT);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('comes back when the sheet refuses to close', async () => {
    await openAndPull(true, 250);
    await wait(32);
    await wait(1500);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(shift()).toBeCloseTo(0);
  });

  it('comes back from a short, slow pull without asking', async () => {
    await openAndPull(false, 60);
    await wait(1500);
    expect(onClose).not.toHaveBeenCalled();
    expect(shift()).toBeCloseTo(0);
  });
});
