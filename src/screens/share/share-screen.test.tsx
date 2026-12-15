import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { t } from '@/copy';
import { haptics } from '@/components/motion';
import { gameState, type Round, type RoundEvent } from '@/domain';
import { providersFor } from '@/testing/providers';
import { venues } from '@/venue/venues';

import { captureCard, saveCard, sendCard } from './share-actions';
import { ShareScreen } from './share-screen';
import { shareView } from './share-view';

jest.mock('./share-actions', () => ({
  captureCard: jest.fn(async () => 'file:///card.png'),
  sendCard: jest.fn(async () => undefined),
  saveCard: jest.fn(async () => 'saved'),
  pickPhoto: jest.fn(async () => ({ kind: 'cancelled' })),
}));

const round: Round = {
  joinCode: '1234',
  course: { holes: [{ number: 1, par: 3 }] },
  balls: [
    { id: 'blue', colorName: 'Blue' },
    { id: 'red', colorName: 'Red' },
  ],
};

function view() {
  const events: RoundEvent[] = [
    { type: 'playerNamed', ball: 'blue', name: 'Mike', seq: 1 },
    { type: 'stroke', hole: 1, ball: 'blue', seq: 2 },
    { type: 'ballHoled', hole: 1, ball: 'blue', seq: 3 },
    { type: 'stroke', hole: 1, ball: 'red', seq: 4 },
    { type: 'stroke', hole: 1, ball: 'red', seq: 5 },
    { type: 'ballHoled', hole: 1, ball: 'red', seq: 6 },
  ];
  const game = gameState(round, events, { strokeCap: 9 });
  return shareView(game, round, 'blue', venues.cync, new Date(2026, 11, 8));
}

const Providers = providersFor(venues.cync);
const wrapper = ({ children }: { children: ReactNode }) => (
  <GestureHandlerRootView>
    <Providers>{children}</Providers>
  </GestureHandlerRootView>
);

async function setup() {
  const onClose = jest.fn();
  const v = view();
  await render(<ShareScreen view={v} onClose={onClose} />, { wrapper });
  await act(async () => {
    fireEvent(screen.getByTestId('share-cards'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 600 } },
    });
  });
  return { onClose, view: v };
}

describe('Share', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the three cards, the first one first', async () => {
    await setup();
    expect(screen.getByLabelText('Totals, 1 of 3')).toBeTruthy();
    expect(screen.getAllByText('Mike takes it!').length).toBeGreaterThan(0);
    expect(screen.getByText('Every hole')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(3);
  });

  it('closes with ×', async () => {
    const { onClose } = await setup();
    fireEvent.press(screen.getByLabelText(t().common.close));
    expect(onClose).toHaveBeenCalled();
  });

  it('sends the card in view with the share text', async () => {
    const { view: v } = await setup();
    await act(async () => fireEvent.press(screen.getByText(t().share.send)));
    expect(captureCard).toHaveBeenCalledTimes(1);
    expect(sendCard).toHaveBeenCalledWith('file:///card.png', v.text);
  });

  it('saves to Photos and shows the tick for a moment', async () => {
    jest.useFakeTimers();
    await setup();
    await act(async () => fireEvent.press(screen.getByLabelText(t().share.save)));
    expect(saveCard).toHaveBeenCalledWith('file:///card.png');
    expect(screen.getByLabelText(t().share.saved)).toBeTruthy();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1500);
    });
    expect(screen.getByLabelText(t().share.save)).toBeTruthy();
    jest.useRealTimers();
  });

  it('says so when Photos access is refused', async () => {
    jest.mocked(saveCard).mockResolvedValueOnce('denied');
    await setup();
    await act(async () => fireEvent.press(screen.getByLabelText(t().share.save)));
    expect(screen.getByText(t().share.noPhotosAccess)).toBeTruthy();
  });

  it('plays nothing and sets no timer once closed while saving', async () => {
    jest.useFakeTimers();
    const tap = jest.spyOn(haptics, 'tap');
    let done: (value: 'saved') => void = () => {};
    jest.mocked(saveCard).mockReturnValueOnce(new Promise((resolve) => (done = resolve)));
    await setup();
    await act(async () => fireEvent.press(screen.getByLabelText(t().share.save)));
    await screen.unmount();
    await act(async () => done('saved'));
    await act(async () => jest.advanceTimersByTimeAsync(2000));
    expect(tap).not.toHaveBeenCalled();
    tap.mockRestore();
    jest.useRealTimers();
  });
});
