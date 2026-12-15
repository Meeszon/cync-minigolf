import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { layout, roundLayout } from '@/theme/layout';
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

  it('on Stats, lights Stats and leads back from the centre', async () => {
    const onStats = jest.fn();
    const { onCentre } = await setup({ centre: { kind: 'join' }, active: 'stats', onStats });
    const stats = screen.getByTestId('nav-stats');
    expect(stats.props.accessibilityState).toMatchObject({ selected: true, disabled: true });
    await fireEvent.press(stats);
    expect(onStats).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it('on Stats over the round, keeps Stats lit once the round starts, and leads back to the hole', async () => {
    const onScores = jest.fn();
    const { onCentre } = await setup({ active: 'stats', onScores });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Stats' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it('in a round that has started, Scores takes the right tab; lit on Scores', async () => {
    const onScores = jest.fn();
    const onStats = jest.fn();
    await setup({ centre: { ...round, started: false }, onScores, onStats });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Stats' })).toBeTruthy();
    await screen.unmount();

    const { onCentre } = await setup({ onScores, onStats });
    expect(screen.queryByRole('tab', { name: 'Stats' })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Scores' }));
    expect(onScores).toHaveBeenCalledTimes(1);
    await screen.unmount();

    await setup({ onScores, active: 'scores', onCentre });
    expect(screen.getByRole('tab', { name: 'Scores' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onCentre).toHaveBeenCalledTimes(1);
  });

  it("calls the round's ring only once the round has started", async () => {
    const onPress = jest.fn();
    await setup({ centre: { ...round, started: false, onPress } });
    fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onPress).not.toHaveBeenCalled();
  });

  describe('layout', () => {
    type Host = {
      type: string;
      props: Record<string, unknown>;
      children: (Host | string)[] | null;
    };

    function cells(): Host[] {
      const find = (node: Host): Host | undefined => {
        if (node.props.accessibilityLabel === 'Main') return node;
        for (const child of node.children ?? []) {
          if (typeof child !== 'string') {
            const found = find(child);
            if (found) return found;
          }
        }
      };
      const nav = find(screen.toJSON() as Host);
      return (nav?.children ?? []) as Host[];
    }

    it.each<[string, Partial<Parameters<typeof BottomNav>[0]>]>([
      ['Join', { centre: { kind: 'join' } }],
      ['Return balls', { centre: { kind: 'roundOver', label: 'Your round' } }],
      ['not started', { centre: { ...round, started: false } }],
      ['the round', {}],
      ['Scores', { active: 'scores' }],
      ['Order over Join', { centre: { kind: 'join' }, active: 'order' }],
      ['Order over the round', { active: 'order' }],
      ['Stats', { centre: { kind: 'join' }, active: 'stats' }],
      ['Stats over the round', { centre: { ...round, started: false }, active: 'stats' }],
    ])('on %s, each tab is the only child of its cell, at the tab size', async (_, props) => {
      await setup(props);
      const inRound = (props.centre ?? round).kind === 'round';
      const tab = inRound ? roundLayout.navTab : layout.navTabSize;
      const centre = layout.navCentreSize;
      const [left, middle, right] = cells();
      expect(cells()).toHaveLength(3);
      for (const [cell, size, ids] of [
        [left, tab, ['nav-order']],
        [middle, centre, ['nav-centre']],
        [right, tab, ['nav-stats', 'nav-scores']],
      ] as const) {
        expect(cell.children).toHaveLength(1);
        const child = cell.children?.[0] as Host;
        expect(ids).toContain(child.props.testID);
        const style = StyleSheet.flatten(child.props.style as ViewStyle);
        expect(style).toMatchObject({ width: size, height: size });
        expect(style?.position).not.toBe('absolute');
      }
      expect(StyleSheet.flatten(middle.props.style as object)).toMatchObject({
        width: inRound ? roundLayout.navCentreColumn : `${100 / 3}%`,
        flex: 0,
      });
    });
  });
});
