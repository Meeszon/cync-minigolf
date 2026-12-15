import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { BottomNav, type NavCentre } from './bottom-nav';
import { holesPlayed } from './nav-centre';

const round: NavCentre = {
  kind: 'round',
  hole: 4,
  holes: 18,
  started: true,
  label: 'Back to the round, hole 4',
};

type Props = Partial<Parameters<typeof BottomNav>[0]>;

async function setup(props: Props = {}) {
  const onOrder = jest.fn();
  const onCentre = jest.fn();
  await render(<BottomNav centre={round} onOrder={onOrder} onCentre={onCentre} {...props} />, {
    wrapper: providersFor(venues.cync),
  });
  return { onOrder, onCentre };
}

const tab = (name: string) => screen.getByRole('tab', { name });
const selected = (name: string) => tab(name).props.accessibilityState?.selected;

describe('BottomNav', () => {
  it('is a tab list of Order, the centre and Stats', async () => {
    await setup({ centre: { kind: 'join' } });
    expect(screen.getByLabelText('Main')).toBeTruthy();
    expect(screen.getAllByRole('tab').map((t) => t.props.accessibilityLabel)).toEqual([
      'Order food and drinks',
      'Join a round',
      'Stats',
    ]);
  });

  it('opens Order from its tab, with the centre selected and not a way back', async () => {
    const { onOrder, onCentre } = await setup();
    await fireEvent.press(tab('Order food and drinks'));
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(selected('Back to the round, hole 4')).toBe(true);
    expect(selected('Order food and drinks')).toBe(false);
    await fireEvent.press(tab('Back to the round, hole 4'));
    expect(onCentre).not.toHaveBeenCalled();
  });

  it.each<[string, NavCentre]>([
    ['Join a round', { kind: 'join' }],
    ['Your round', { kind: 'roundOver', label: 'Your round' }],
    ['Back to the round, hole 4', round],
  ])('on Order, lights Order and leads back from the centre (%s)', async (centreName, centre) => {
    const { onOrder, onCentre } = await setup({ centre, active: 'order' });
    expect(tab('Order food and drinks').props.accessibilityState).toMatchObject({
      selected: true,
      disabled: true,
    });
    await fireEvent.press(tab('Order food and drinks'));
    expect(onOrder).not.toHaveBeenCalled();
    expect(selected(centreName)).toBe(false);
    await fireEvent.press(tab(centreName));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it('says a coupon waits, but not on Order itself', async () => {
    await setup({ orderBadge: true });
    expect(tab('Order food and drinks, free coupon waiting')).toBeTruthy();
    await screen.unmount();
    await setup({ orderBadge: true, active: 'order' });
    expect(tab('Order food and drinks')).toBeTruthy();
  });

  it('on Stats, lights Stats and leads back from the centre', async () => {
    const onStats = jest.fn();
    const { onCentre } = await setup({ centre: { kind: 'join' }, active: 'stats', onStats });
    expect(tab('Stats').props.accessibilityState).toMatchObject({ selected: true, disabled: true });
    await fireEvent.press(tab('Stats'));
    expect(onStats).not.toHaveBeenCalled();
    await fireEvent.press(tab('Join a round'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it('on Stats over the round, keeps Stats once the round starts and leads back to the hole', async () => {
    const onScores = jest.fn();
    const { onCentre } = await setup({ active: 'stats', onScores });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    expect(selected('Stats')).toBe(true);
    await fireEvent.press(tab('Back to the round, hole 4'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it('in a round that has started, Scores takes the right tab; lit on Scores', async () => {
    const onScores = jest.fn();
    const onStats = jest.fn();
    await setup({ centre: { ...round, started: false }, onScores, onStats });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    await fireEvent.press(tab('Stats'));
    expect(onStats).toHaveBeenCalledTimes(1);
    await screen.unmount();

    await setup({ onScores, onStats });
    expect(screen.queryByRole('tab', { name: 'Stats' })).toBeNull();
    await fireEvent.press(tab('Scores'));
    expect(onScores).toHaveBeenCalledTimes(1);
    await screen.unmount();

    const { onCentre } = await setup({ onScores, active: 'scores' });
    expect(selected('Scores')).toBe(true);
    await fireEvent.press(tab('Back to the round, hole 4'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it("presses the round's centre only once the round has started", async () => {
    const onPress = jest.fn();
    await setup({ centre: { ...round, started: false, label: 'Hole 1', onPress } });
    await fireEvent.press(tab('Hole 1'));
    expect(onPress).not.toHaveBeenCalled();
    await screen.unmount();

    await setup({ centre: { ...round, label: 'Hole 4', onPress } });
    await fireEvent.press(tab('Hole 4'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows the hole number in a round', async () => {
    await setup();
    expect(screen.getByText('4')).toBeTruthy();
  });

  it('shows the progress ring round the centre in a round and after it, not on Join', async () => {
    await setup();
    expect(screen.getByTestId('nav-progress')).toBeTruthy();
    await screen.unmount();
    await setup({ centre: { kind: 'roundOver', label: 'Your round' } });
    expect(screen.getByTestId('nav-progress')).toBeTruthy();
    await screen.unmount();
    await setup({ centre: { kind: 'join' } });
    expect(screen.queryByTestId('nav-progress')).toBeNull();
  });

  it('stands in the same place in and out of a round', async () => {
    const place = () =>
      StyleSheet.flatten(screen.getByLabelText('Main').props.style as ViewStyle) as ViewStyle;
    await setup({ centre: { kind: 'join' } });
    const join = place();
    await screen.unmount();
    await setup();
    expect(place()).toEqual(join);
  });
});

describe('holesPlayed', () => {
  it('counts the holes before this one, and all of them once the round is over', () => {
    expect(holesPlayed({ ...round, hole: 1 })).toBe(0);
    expect(holesPlayed({ ...round, hole: 10 })).toBe(0.5);
    expect(holesPlayed({ ...round, hole: 18 })).toBe(17 / 18);
    expect(holesPlayed({ kind: 'roundOver', label: 'Your round' })).toBe(1);
  });

  it('has nothing to count on Join', () => {
    expect(holesPlayed({ kind: 'join' })).toBeNull();
  });
});
