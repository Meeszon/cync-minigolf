import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { PickCourseScreen } from './pick-course-screen';

jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));

const courses = venues.par.courses ?? [];

async function show(startId: string | null) {
  const onPlay = jest.fn();
  const onBack = jest.fn();
  await render(
    <PickCourseScreen courses={courses} startId={startId} onBack={onBack} onPlay={onPlay} />,
    { wrapper: providersFor(venues.par) },
  );
  return { onPlay, onBack };
}

describe('PickCourseScreen', () => {
  it('opens on Fern with nothing picked, and plays it', async () => {
    const { onPlay } = await show(null);
    expect(screen.getByText('Pick your course')).toBeTruthy();
    expect(screen.getByLabelText('Fern, skill 2 of 3, 18 holes · Par 50')).toBeTruthy();
    fireEvent.press(screen.getByTestId('play-course-button'));
    expect(onPlay).toHaveBeenCalledWith('fern');
  });

  it('opens on the course in play', async () => {
    const { onPlay } = await show('slate');
    expect(screen.getByLabelText('Slate, skill 3 of 3, 18 holes · Par 56')).toBeTruthy();
    expect(screen.getByLabelText('Play Slate')).toBeTruthy();
    fireEvent.press(screen.getByTestId('play-course-button'));
    expect(onPlay).toHaveBeenCalledWith('slate');
  });

  it('goes back', async () => {
    const { onBack } = await show(null);
    fireEvent.press(screen.getByLabelText('Back'));
    expect(onBack).toHaveBeenCalled();
  });
});
