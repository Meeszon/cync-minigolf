import { render, screen } from '@testing-library/react-native';

import { gameState, type Round, type RoundEvent } from '@/domain';
import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { ReturnBallsScreen } from './return-balls-screen';

// Skia is native; the screen's logic is what is tested here.
jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('@/components/ball', () => ({ FlatBall: () => null, useBallArt: () => null }));

const round: Round = {
  joinCode: '1234',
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
