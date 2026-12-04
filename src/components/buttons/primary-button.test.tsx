import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { PrimaryButton } from './primary-button';

describe('PrimaryButton', () => {
  it('shows its label in the venue ink and takes a tap', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="This is my ball" onPress={onPress} />, {
      wrapper: providersFor(venues.par),
    });
    expect(screen.getByText('This is my ball')).toHaveStyle({ color: venues.par.brand.colors.ink });
    await fireEvent.press(screen.getByRole('button', { name: 'This is my ball' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('still takes a tap when dimmed, and says it is not ready', async () => {
    const onPress = jest.fn();
    await render(<PrimaryButton label="Continue" dimmed onPress={onPress} />, {
      wrapper: providersFor(),
    });
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('swaps to a new label in place', async () => {
    const wrapper = providersFor();
    const { rerender } = await render(
      <PrimaryButton label="This is my ball" onPress={() => {}} />,
      {
        wrapper,
      },
    );
    await rerender(<PrimaryButton label="Continue" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Continue' })).toBeOnTheScreen();
  });
});
