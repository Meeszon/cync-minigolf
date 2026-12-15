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

describe('ScoreStepper', () => {
  beforeEach(() => jest.clearAllMocks());

  it('ticks each step of a drafted change', async () => {
    await render(<Row start={3} sensed={3} />, { wrapper: providersFor() });
    await more();
    await more();
    expect(screen.getByLabelText('Sam: 5')).toBeOnTheScreen();
    expect(haptics.tick).toHaveBeenCalledTimes(2);
    expect(haptics.tap).not.toHaveBeenCalled();
  });

  it('taps on a step back onto the sensed count', async () => {
    await render(<Row start={3} sensed={3} />, { wrapper: providersFor() });
    await more();
    await less();
    expect(haptics.tick).toHaveBeenCalledTimes(1);
    expect(haptics.tap).toHaveBeenCalledTimes(1);
  });

  it('undoing a sent fix lands on the count with a tap', async () => {
    await render(<Row start={5} sensed={3} />, { wrapper: providersFor() });
    await less();
    expect(haptics.tick).toHaveBeenCalledTimes(1);
    await less();
    expect(haptics.tap).toHaveBeenCalledTimes(1);
    await less();
    expect(haptics.tick).toHaveBeenCalledTimes(2);
  });
});
