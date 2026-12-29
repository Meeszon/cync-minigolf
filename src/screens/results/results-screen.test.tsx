import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/copy';
import { haptics } from '@/components/motion';
import { gameState, type Round, type RoundEvent } from '@/domain';
import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { ResultsScreen } from './results-screen';

jest.mock('./podium/podium-card', () => ({ PodiumCard: () => null }));
jest.mock('./race/race-card', () => ({ RaceCard: () => null }));
jest.mock('./leaderboard/leaderboard-card', () => ({ LeaderboardCard: () => null }));
jest.mock('./fireworks/fireworks', () => ({ Fireworks: () => null }));
jest.mock('./steps/carry', () => ({ FlyLayer: () => null, measureView: async () => null }));

const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: { holes: [{ number: 1, par: 3 }] },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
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

async function setup(returned = false, venue = venues.cync, dayPass = false) {
  const onHome = jest.fn();
  const onShare = jest.fn();
  await render(
    <ResultsScreen
      game={gameOf(returned)}
      round={{ ...round, dayPass }}
      you="blue"
      field={null}
      fieldFailed={false}
      onRetryField={jest.fn()}
      onHome={onHome}
      onShare={onShare}
    />,
    { wrapper: providersFor(venue) },
  );
  return { onHome, onShare };
}

async function settle() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
}

const tapMidway = async (label: string) => {
  await act(async () => {
    fireEvent.press(screen.getByLabelText(label));
    await jest.advanceTimersByTimeAsync(100);
  });
};

const press = async (label: string) => {
  await act(async () => fireEvent.press(screen.getByLabelText(label)));
  await settle();
};

const copy = t();
const warning = copy.results.close;
const { close } = copy.common;
const { back, share } = copy.results;

describe('Results', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  describe('the header', () => {
    it('opens Share', async () => {
      const { onShare } = await setup();
      await press(share);
      expect(onShare).toHaveBeenCalledTimes(1);
    });

    it('has × on the podium and Back on the later steps', async () => {
      await setup();
      expect(screen.getByLabelText(close)).toBeTruthy();
      expect(screen.queryByLabelText(back)).toBeNull();

      await press('Next: against par');
      expect(screen.getByLabelText(back)).toBeTruthy();
      expect(screen.queryByLabelText(close)).toBeNull();

      await press('Next: the leaderboard');
      expect(screen.getByLabelText(back)).toBeTruthy();
    });

    it('goes back a step at a time to the podium', async () => {
      await setup();
      await press('Next: against par');
      await press('Next: the leaderboard');
      await press(back);
      expect(screen.getByLabelText('Next: the leaderboard')).toBeTruthy();
      await press(back);
      expect(screen.getByLabelText('Next: against par')).toBeTruthy();
      expect(screen.getByLabelText(close)).toBeTruthy();
    });
  });

  it('takes a Next tapped while the step before is still landing', async () => {
    await setup();
    await tapMidway('Next: against par');
    await tapMidway('Next: the leaderboard');
    await settle();
    await settle();
    expect(screen.getByLabelText('Home')).toBeTruthy();
  });

  it('ticks as a step lands, but not once the screen is gone', async () => {
    const tick = jest.spyOn(haptics, 'tick');
    await setup();
    await press('Next: against par');
    expect(tick).toHaveBeenCalledTimes(1);

    await tapMidway('Next: the leaderboard');
    await screen.unmount();
    await settle();
    expect(tick).toHaveBeenCalledTimes(1);
    tick.mockRestore();
  });

  it('does not tick for a step landing after Home', async () => {
    const tick = jest.spyOn(haptics, 'tick');
    const { onHome } = await setup();
    await press('Next: against par');
    tick.mockClear();
    await tapMidway('Next: the leaderboard');
    await act(async () => fireEvent.press(screen.getByLabelText('Home')));
    await settle();
    expect(onHome).toHaveBeenCalledTimes(1);
    expect(tick).not.toHaveBeenCalled();
    tick.mockRestore();
  });

  describe('closing', () => {
    it.each(Object.values(venues))('× asks first, and Stay stays ($id)', async (venue) => {
      const { onHome } = await setup(false, venue);
      expect(screen.queryByText(warning.gone)).toBeNull();

      await press(close);
      expect(screen.getByText(warning.gone)).toBeTruthy();
      expect(screen.getByText(warning.ballsNext)).toBeTruthy();
      expect(onHome).not.toHaveBeenCalled();

      await press(warning.stay);
      expect(screen.queryByText(warning.gone)).toBeNull();
      expect(screen.getByLabelText(close)).toBeTruthy();
      expect(onHome).not.toHaveBeenCalled();
    });

    it('goes on once confirmed', async () => {
      const { onHome } = await setup();
      await press(close);
      await press(warning.close);
      expect(onHome).toHaveBeenCalledTimes(1);
    });

    it('says nothing about the balls once they are in', async () => {
      await setup(true);
      await press(close);
      expect(screen.getByText(warning.gone)).toBeTruthy();
      expect(screen.queryByText(warning.ballsNext)).toBeNull();
    });

    it('on a day pass, keeps only that the results go', async () => {
      await setup(false, venues.par, true);
      await press(close);
      expect(screen.getByText(warning.gone)).toBeTruthy();
      expect(screen.queryByText(warning.ballsNext)).toBeNull();
    });

    it('Home on the leaderboard does not ask', async () => {
      const { onHome } = await setup();
      await press('Next: against par');
      await press('Next: the leaderboard');
      await press('Home');
      expect(onHome).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(warning.gone)).toBeNull();
    });
  });
});
