import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useMemo } from 'react';
import { useStore } from 'zustand';

import { createRoundStore, type RoundStore } from '@/round/round-store';
import { createSimulator } from '@/round/simulator';
import { memoryStorage } from '@/round/storage';
import { createManualScheduler } from '@/round/testing/manual-scheduler';
import { providersFor } from '@/testing/providers';

import { HELP_COPY } from '../help-copy';
import { GROUP_ROUND_COPY, groupRows } from './group-flow';
import { GroupRoundScreen } from './group-round-screen';

jest.mock('@/components/ball', () => ({ useBallArt: () => null, FlatBall: () => null }));

async function setup() {
  const scheduler = createManualScheduler();
  const { service, controls: simulator } = createSimulator({ scheduler, strokeCap: 9 });
  const round = simulator.startRound({ seed: 3, ballCount: 4 });
  const store = createRoundStore({
    service,
    storage: memoryStorage(),
    rules: { strokeCap: 9 },
  });
  await store.getState().join(round.joinCode);
  await store.getState().claimBall(round.balls[0].id);
  await store.getState().nameBall(round.balls[0].id, 'Sam');
  const onClose = jest.fn();
  await render(<Connected store={store} onClose={onClose} />, { wrapper: providersFor() });
  return { simulator, store, round, onClose };
}

function Connected({ store, onClose }: { store: RoundStore; onClose: () => void }) {
  const round = useStore(store, (s) => s.round);
  const players = useStore(store, (s) => s.game?.players);
  const mine = useStore(store, (s) => s.claimedBall);
  const rows = useMemo(
    () => (round && players ? groupRows(round.balls, players, mine) : []),
    [mine, players, round],
  );
  return (
    <GroupRoundScreen
      rows={rows}
      nameBall={(ball, name) => store.getState().nameBall(ball, name)}
      onClose={onClose}
    />
  );
}

function nameOf(store: RoundStore, ball: string) {
  return store.getState().game?.players.find((p) => p.ball === ball)?.name;
}

describe('Your group during the round', () => {
  it('shows your own name as a field you can change, tagged You', async () => {
    const { store, round } = await setup();
    const you = round.balls[0];
    expect(screen.getByText(GROUP_ROUND_COPY.line)).toBeTruthy();
    expect(screen.getByText('You', { includeHiddenElements: true })).toBeTruthy();
    const field = screen.getByTestId(`group-row-${you.id}-field`);
    expect(field.props.value).toBe('Sam');
    await act(async () => fireEvent.changeText(field, 'Samantha'));
    await act(async () => fireEvent(field, 'blur'));
    expect(nameOf(store, you.id)).toBe('Samantha');
  });

  it('keeps a name that is emptied and left', async () => {
    const { store, round } = await setup();
    const you = round.balls[0];
    const field = screen.getByTestId(`group-row-${you.id}-field`);
    await act(async () => fireEvent.changeText(field, ''));
    await act(async () => fireEvent(field, 'blur'));
    expect(nameOf(store, you.id)).toBe('Sam');
    expect(screen.getByTestId(`group-row-${you.id}-field`).props.value).toBe('Sam');
  });

  it('turns an open seat into a locked row when a phone joins live', async () => {
    const { simulator, round } = await setup();
    const seat = round.balls[1];
    expect(screen.getByTestId(`group-row-${seat.id}-field`)).toBeTruthy();
    await act(async () => {
      simulator.simulatePhoneJoin('Kaitlyn', seat.id);
    });
    expect(screen.queryByTestId(`group-row-${seat.id}-field`)).toBeNull();
    expect(screen.getByText('Kaitlyn')).toBeTruthy();
    expect(screen.getByText('Joined')).toBeTruthy();
  });

  it('sends a name still being typed before going back to the round', async () => {
    const { store, round, onClose } = await setup();
    const seat = round.balls[2];
    await act(async () =>
      fireEvent.changeText(screen.getByTestId(`group-row-${seat.id}-field`), 'Tyler'),
    );
    await act(async () => fireEvent.press(screen.getByTestId('group-round-button')));
    expect(nameOf(store, seat.id)).toBe('Tyler');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('explains adding or removing a player in a sheet', async () => {
    await setup();
    const { title, lines } = HELP_COPY.groupInRound;
    expect(screen.queryByText(title)).toBeNull();
    await act(async () => fireEvent.press(screen.getByLabelText(GROUP_ROUND_COPY.help)));
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByText(lines[0])).toBeTruthy();
  });
});
