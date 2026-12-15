import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { haptics } from '@/components/motion';
import type { FinishedRound } from '@/stats/types';
import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { StatsScreen } from './stats-screen';

jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('@/components/crown/crown', () => ({ Crown: () => null }));
jest.mock('@/components/motion/haptics', () => ({
  ...jest.requireActual('@/components/motion/haptics'),
  haptics: { tick: jest.fn(), soft: jest.fn(), tap: jest.fn(), thud: jest.fn() },
}));

const NOW = new Date(2026, 11, 14, 20, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

const round = (id: string, endedAt: number, scores: number[]): FinishedRound => ({
  id,
  endedAt,
  players: scores.map((vsPar, i) => ({
    name: `${id} ${i}`,
    color: 'Blue',
    vsPar,
    holesInOne: 0,
  })),
});

const history = {
  rounds: [round('Today', NOW - 1000, [1, 2]), round('Earlier', NOW - 3 * DAY, [-4])],
};

function show(onBack = jest.fn()) {
  return render(
    <StatsScreen history={history} now={NOW} centre={{ kind: 'join' }} onBack={onBack} />,
    { wrapper: providersFor() },
  );
}

describe('StatsScreen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each(Object.values(venues))('shows Course stats for today ($id)', async (venue) => {
    await render(
      <StatsScreen history={history} now={NOW} centre={{ kind: 'join' }} onBack={jest.fn()} />,
      { wrapper: providersFor(venue) },
    );
    expect(screen.getByText('Course stats')).toBeTruthy();
    expect(screen.getByLabelText('1 round')).toBeTruthy();
    expect(screen.getByLabelText('Place 1, Today 0, 1 over par')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Today', selected: true })).toBeTruthy();
  });

  it('counts the numbers up to their values', async () => {
    await show();
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(screen.getByLabelText('1 round')).toHaveTextContent('1rounds');
    expect(screen.getByText('+1.5')).toBeTruthy();
  });

  it('switches period, with a tick once the thumb lands', async () => {
    await show();
    await fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
    expect(screen.getByRole('tab', { name: 'Week', selected: true })).toBeTruthy();
    expect(screen.getByLabelText('Place 1, Earlier 0, 4 under par')).toBeTruthy();
    expect(haptics.tick).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(haptics.tick).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(haptics.tick).toHaveBeenCalledTimes(1);
  });

  it('goes back by the nav’s centre', async () => {
    const onBack = jest.fn();
    await show(onBack);
    await fireEvent.press(screen.getByTestId('nav-centre'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows only the header and nav while the history loads', async () => {
    await render(
      <StatsScreen history={null} now={NOW} centre={{ kind: 'join' }} onBack={jest.fn()} />,
      { wrapper: providersFor() },
    );
    expect(screen.getByText('Course stats')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Today' })).toBeNull();
    expect(screen.getByTestId('nav-centre')).toBeTruthy();
  });
});
