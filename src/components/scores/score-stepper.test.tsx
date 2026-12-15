import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { haptics } from '@/components/motion/haptics';
import { providersFor } from '@/testing/providers';

import { ScoreStepper } from './score-stepper';

jest.mock('@/components/motion/haptics', () => ({
  haptics: { tick: jest.fn(), tap: jest.fn() },
}));

/** One row of Fix a score: `start` is the game's score, `sensed` what the sensors counted. */
function Row({ start, sensed }: { start: number; sensed: number }) {
  const [value, setValue] = useState(start);
  return (
    <ScoreStepper
      strokes={value}
      value={value}
      sensed={sensed}
      min={1}
      max={9}
      editable
      onStep={(delta) => setValue((v) => v + delta)}
      accessibilityLabel={`Sam: ${value}`}
      name="Sam"
    />
  );
}

// The parent is one adjustable control, so its − and + are reached through its actions.
const step = (actionName: 'increment' | 'decrement') =>
  fireEvent(screen.getByLabelText(/^Sam: /), 'accessibilityAction', {
    nativeEvent: { actionName },
  });
const less = () => step('decrement');
const more = () => step('increment');
const mark = () => screen.queryByTestId('edited-mark');

describe('ScoreStepper', () => {
  beforeEach(() => jest.clearAllMocks());

  it('marks nothing on a score as the sensors counted it', async () => {
    await render(<Row start={3} sensed={3} />, { wrapper: providersFor() });
    expect(mark()).toBeNull();
  });

  it('marks a score fixed and sent', async () => {
    await render(<Row start={2} sensed={3} />, { wrapper: providersFor() });
    expect(mark()).toBeOnTheScreen();
  });

  it('marks a drafted change, each step a tick', async () => {
    await render(<Row start={3} sensed={3} />, { wrapper: providersFor() });
    await more();
    await more();
    expect(screen.getByLabelText('Sam: 5')).toBeOnTheScreen();
    expect(mark()).toBeOnTheScreen();
    expect(haptics.tick).toHaveBeenCalledTimes(2);
    expect(haptics.tap).not.toHaveBeenCalled();
  });

  it('a step back onto the sensed count is a tap, and the mark goes', async () => {
    await render(<Row start={3} sensed={3} />, { wrapper: providersFor() });
    await more();
    await less();
    expect(mark()).toBeNull();
    expect(haptics.tick).toHaveBeenCalledTimes(1);
    expect(haptics.tap).toHaveBeenCalledTimes(1);
  });

  it('undoing a sent fix lands on the count with a tap', async () => {
    await render(<Row start={5} sensed={3} />, { wrapper: providersFor() });
    await less();
    expect(haptics.tick).toHaveBeenCalledTimes(1);
    expect(mark()).toBeOnTheScreen();
    await less();
    expect(haptics.tap).toHaveBeenCalledTimes(1);
    expect(mark()).toBeNull();
    await less();
    expect(haptics.tick).toHaveBeenCalledTimes(2);
    expect(mark()).toBeOnTheScreen();
  });
});
