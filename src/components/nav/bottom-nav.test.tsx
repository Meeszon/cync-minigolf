import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { BottomNav, type NavCentre } from './bottom-nav';

const round: NavCentre = {
  kind: 'round',
  hole: 4,
  holes: 18,
  started: true,
  label: 'Back to the round, hole 4',
};

async function setup(props: Partial<Parameters<typeof BottomNav>[0]> = {}) {
  const onOrder = jest.fn();
  const onCentre = jest.fn();
  await render(<BottomNav centre={round} onOrder={onOrder} onCentre={onCentre} {...props} />, {
    wrapper: providersFor(venues.cync),
  });
  return { onOrder, onCentre };
}

describe('BottomNav', () => {
  it('opens Order from its tab, with the centre selected', async () => {
    const { onOrder, onCentre } = await setup({ onCentre: undefined });
    fireEvent.press(screen.getByTestId('nav-order'));
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('nav-centre').props.accessibilityState).toMatchObject({
      selected: true,
    });
    fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onCentre).not.toHaveBeenCalled();
  });

  it.each<NavCentre>([{ kind: 'join' }, { kind: 'roundOver', label: 'Your round' }, round])(
    'on Order, lights Order and leads back from the centre ($kind)',
    async (centre) => {
      const { onOrder, onCentre } = await setup({ centre, active: 'order' });
      const order = screen.getByTestId('nav-order');
      expect(order.props.accessibilityState).toMatchObject({ selected: true, disabled: true });
      fireEvent.press(order);
      expect(onOrder).not.toHaveBeenCalled();
      expect(screen.getByTestId('nav-centre').props.accessibilityState).toMatchObject({
        selected: false,
      });
      fireEvent.press(screen.getByTestId('nav-centre'));
      expect(onCentre).toHaveBeenCalledTimes(1);
    },
  );

  it('shows the coupon waiting, but not on Order itself', async () => {
    await setup({ orderBadge: true });
    expect(screen.getByLabelText('Order food and drinks, free coupon waiting')).toBeTruthy();
    await screen.unmount();
    await setup({ orderBadge: true, active: 'order' });
    expect(screen.getByLabelText('Order food and drinks')).toBeTruthy();
  });

  it("calls the round's ring only once the round has started", async () => {
    const onPress = jest.fn();
    await setup({ centre: { ...round, started: false, onPress } });
    fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
