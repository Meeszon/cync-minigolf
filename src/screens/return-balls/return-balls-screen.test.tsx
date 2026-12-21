import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/copy';

import { gameState, type Round, type RoundEvent } from '@/domain';
import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { ReturnBallsScreen } from './return-balls-screen';

jest.mock('@/components/ball', () => ({ FlatBall: () => null, useBallArt: () => null }));

const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: { holes: [{ number: 1, par: 3 }] },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
    { id: 'pink', colorName: 'Pink' },
  ],
};

function gameOf(returned: boolean) {
  const events: RoundEvent[] = [];
  for (const ball of round.balls) {
    events.push({ type: 'ballHoled', hole: 1, ball: ball.id, seq: events.length + 1 });
  }
  if (returned) events.push({ type: 'roundEnded', seq: events.length + 1 });
  return gameState(round, events, { strokeCap: 9 });
}

describe('ReturnBallsScreen', () => {
  it.each(Object.values(venues))('asks for the balls back ($id)', async (venue) => {
    const onReturned = jest.fn();
    await render(<ReturnBallsScreen game={gameOf(false)} round={round} onReturned={onReturned} />, {
      wrapper: providersFor(venue),
    });
    expect(screen.getByText('Return your balls')).toBeTruthy();
    expect(
      screen.getByText('Don’t forget to bring all three back to the front desk before you leave.'),
    ).toBeTruthy();
    expect(screen.getByLabelText('3 balls to hand in: Blue, Red, Pink')).toBeTruthy();
    expect(screen.getByLabelText('Your round, 1 of 1 holes played')).toBeTruthy();
    expect(onReturned).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Play another round')).toBeNull();
  });

  it('offers another round on a day pass, and says so when it can’t reach the round', async () => {
    const onPlayAnother = jest.fn(async () => ({ ok: false, reason: 'unreachable' }) as const);
    await render(
      <ReturnBallsScreen
        game={gameOf(false)}
        round={{ ...round, venue: 'par', dayPass: true }}
        onReturned={jest.fn()}
        onPlayAnother={onPlayAnother}
      />,
      { wrapper: providersFor(venues.par) },
    );
    expect(screen.getByText('Done for today?')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByLabelText('Play another round')));
    expect(onPlayAnother).toHaveBeenCalledTimes(1);
    expect(screen.getByText(t().error.unreachable)).toBeTruthy();
  });

  it('ends once the desk has the balls back', async () => {
    const onReturned = jest.fn();
    const ui = (returned: boolean) => (
      <ReturnBallsScreen game={gameOf(returned)} round={round} onReturned={onReturned} />
    );
    const { rerender } = await render(ui(false), { wrapper: providersFor() });
    await rerender(ui(true));
    expect(onReturned).toHaveBeenCalledTimes(1);
  });
});
