import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { PlayerRow, rowSeatMark } from './player-row';

// The ball itself is drawn by Skia (native); here only the row around it is tested.
jest.mock('@shopify/react-native-skia', () => ({ Canvas: () => null }));
jest.mock('../ball/ball', () => ({ Ball: () => null }));

describe('PlayerRow', () => {
  it('shows a joined player with their tag', async () => {
    await render(<PlayerRow art={null} color="#D7191C" kind="joined" name="Mike" tag="Joined" />, {
      wrapper: providersFor(),
    });
    expect(screen.getByText('Mike')).toBeOnTheScreen();
    expect(screen.getByLabelText('Mike, Joined')).toBeOnTheScreen();
  });

  it('is a name field for an open seat, called by its color', async () => {
    const onChangeText = jest.fn();
    await render(
      <PlayerRow
        art={null}
        color="#EE6A00"
        kind="field"
        value=""
        placeholder="Orange"
        onChangeText={onChangeText}
        accessibilityLabel="Orange ball, name"
      />,
      { wrapper: providersFor() },
    );
    const field = screen.getByLabelText('Orange ball, name');
    expect(field).toHaveProp('placeholder', 'Orange');
    await fireEvent.changeText(field, 'Tyler');
    expect(onChangeText).toHaveBeenCalledWith('Tyler');
  });

  it('prints a row ball’s mark 21 across on 40', () => {
    expect(rowSeatMark(40, 21) * 0.46 * 40).toBeCloseTo(21);
  });
});
