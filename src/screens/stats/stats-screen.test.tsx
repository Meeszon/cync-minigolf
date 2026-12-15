import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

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
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(haptics.tick).mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it.each(Object.values(venues))('shows Course stats for today ($id)', async (venue) => {
    await render(
      <StatsScreen history={history} now={NOW} centre={{ kind: 'join' }} onBack={jest.fn()} />,
      { wrapper: providersFor(venue) },
    );
    expect(screen.getByText('Course stats')).toBeTruthy();
    expect(screen.getByLabelText('1 round')).toBeTruthy();
    expect(screen.getByLabelText('Place 1, Today 0, 1 stroke over par')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Today', selected: true })).toBeTruthy();
  });

  it('counts the numbers up to their values', async () => {
    await show();
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(within(screen.getByLabelText('1 round')).getByText('1')).toBeTruthy();
    expect(screen.getByText('+1.5')).toBeTruthy();
  });

  it('switches period, with a tick once the thumb lands', async () => {
    await show();
    await fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
    expect(screen.getByRole('tab', { name: 'Week', selected: true })).toBeTruthy();
    expect(screen.getByLabelText('Place 1, Earlier 0, 4 strokes under par')).toBeTruthy();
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

  it('opens on the week when nobody finished a round today', async () => {
    await render(
      <StatsScreen
        history={{ rounds: [history.rounds[1]] }}
        now={NOW}
        centre={{ kind: 'join' }}
        onBack={jest.fn()}
      />,
      { wrapper: providersFor() },
    );
    expect(screen.getByRole('tab', { name: 'Week', selected: true })).toBeTruthy();
  });

  it('picks the course from the title or the left button, with a tick for a new one only', async () => {
    const onCourse = jest.fn();
    const onFern = { rounds: history.rounds.map((r) => ({ ...r, courseId: 'fern' })) };
    const courses = [
      { id: 'fern', name: 'Fern', line: '18 holes · par 50', said: 'Fern, 18 holes, par 50' },
      { id: 'slate', name: 'Slate', line: '18 holes · par 56', said: 'Slate, 18 holes, par 56' },
    ];
    const view = (course: string) => (
      <StatsScreen
        history={onFern}
        now={NOW}
        course={course}
        courses={courses}
        onCourse={onCourse}
        centre={{ kind: 'join' }}
        onBack={jest.fn()}
      />
    );
    const { rerender } = await render(view('fern'), { wrapper: providersFor(venues.par) });
    await fireEvent.press(screen.getByRole('button', { name: 'Change course' }));
    await fireEvent.press(
      screen.getByRole('radio', { name: 'Fern, 18 holes, par 50', checked: true }),
    );
    expect(haptics.tick).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Course: Fern. Change course' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Slate, 18 holes, par 56' }));
    expect(onCourse).toHaveBeenCalledWith('slate');
    expect(haptics.tick).toHaveBeenCalledTimes(1);
    await rerender(view('slate'));
    expect(screen.getByText('No rounds finished yet today.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Course: Slate. Change course' })).toBeTruthy();
  });

  it('has a plain title where the venue has one course', async () => {
    await show();
    expect(screen.getByRole('header', { name: 'Course stats' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Change course/ })).toBeNull();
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
