import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { PickCourseScreen } from './pick-course-screen';

const courses = venues.par.courses ?? [];

async function show(startId: string | null) {
  const onPlay = jest.fn();
  const onClose = jest.fn();
  await render(
    <PickCourseScreen courses={courses} startId={startId} onClose={onClose} onPlay={onPlay} />,
    { wrapper: providersFor(venues.par) },
  );
  return { onPlay, onClose };
}

describe('PickCourseScreen', () => {
  it('opens on Fern with nothing picked, and plays it', async () => {
    const { onPlay } = await show(null);
    expect(screen.getByText('Which course?')).toBeTruthy();
    expect(screen.getByLabelText('Fern, skill 2 of 3, 9 holes · Par 24')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Play Fern' }));
    expect(onPlay).toHaveBeenCalledWith('fern');
  });

  it('opens on the course in play', async () => {
    const { onPlay } = await show('slate');
    expect(screen.getByLabelText('Slate, skill 3 of 3, 18 holes · Par 56')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Play Slate' }));
    expect(onPlay).toHaveBeenCalledWith('slate');
  });

  it('closes', async () => {
    const { onClose } = await show(null);
    fireEvent.press(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalled();
  });
});
