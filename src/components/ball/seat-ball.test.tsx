import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { SeatBall } from './seat-ball';

// The ball itself is drawn by Skia (native); here only the seat around it is tested.
jest.mock('@shopify/react-native-skia', () => ({ Canvas: () => null }));
jest.mock('./ball', () => ({ Ball: () => null }));

const base = {
  art: null,
  color: '#0B6FD8',
  size: 96,
  width: 148,
  labelGap: 18,
  label: 'Blue',
  accessibilityLabel: 'Blue ball',
};

describe('SeatBall', () => {
  it('takes a tap and shows its label', async () => {
    const onPress = jest.fn();
    await render(<SeatBall {...base} onPress={onPress} />, { wrapper: providersFor() });
    await fireEvent.press(screen.getByRole('button', { name: 'Blue ball' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Blue')).toBeOnTheScreen();
  });

  it('is selected when picked', async () => {
    await render(<SeatBall {...base} picked />, { wrapper: providersFor() });
    expect(screen.getByRole('button', { name: 'Blue ball' })).toBeSelected();
  });
});
