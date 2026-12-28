import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useMemo } from 'react';
import { useStore } from 'zustand';

import { t } from '@/copy';
import { groupRows } from '@/components/group/group-rows';
import { createRoundStore, type RoundStore } from '@/round/round-store';
import { createSimulator } from '@/round/simulator';
import { memoryStorage } from '@/round/storage';
import { createManualScheduler } from '@/round/testing/manual-scheduler';
import { providersFor } from '@/testing/providers';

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

const field = (ball: { colorName: string }, yours = false) =>
  screen.queryByLabelText(t().group.fieldLabel(ball.colorName, yours));

function nameOf(store: RoundStore, ball: string) {
  return store.getState().game?.players.find((p) => p.ball === ball)?.name;
}

describe('Your group during the round', () => {
  it('shows your own name as a field you can change, tagged You', async () => {
    const { store, round } = await setup();
    const you = round.balls[0];
    expect(screen.getByText(t().group.inRound.line)).toBeTruthy();
    expect(screen.getByText('You', { includeHiddenElements: true })).toBeTruthy();
    const input = field(you, true)!;
    expect(input.props.value).toBe('Sam');
    await act(async () => fireEvent.changeText(input, 'Samantha'));
    await act(async () => fireEvent(input, 'blur'));
    expect(nameOf(store, you.id)).toBe('Samantha');
  });

  it('gives an emptied name its ball’s colour back', async () => {
    const { store, round } = await setup();
    const you = round.balls[0];
    const input = field(you, true)!;
    await act(async () => fireEvent.changeText(input, ''));
    await act(async () => fireEvent(input, 'blur'));
    expect(nameOf(store, you.id)).toBe(you.colorName);
    expect(field(you, true)!.props.value).toBe('');
  });

  it('goes back to the old name when the new one is too short', async () => {
    const { store, round } = await setup();
    const you = round.balls[0];
    const input = field(you, true)!;
    await act(async () => fireEvent.changeText(input, 'S😀'));
    expect(field(you, true)!.props.value).toBe('S');
    await act(async () => fireEvent(input, 'blur'));
    expect(nameOf(store, you.id)).toBe('Sam');
    expect(field(you, true)!.props.value).toBe('Sam');
  });

  it('turns an open seat into a locked row when a phone joins live', async () => {
    const { simulator, round } = await setup();
    const seat = round.balls[1];
    expect(field(seat)).toBeTruthy();
    await act(async () => {
      simulator.simulatePhoneJoin('Kaitlyn', seat.id);
    });
    expect(field(seat)).toBeNull();
    expect(screen.getByText('Kaitlyn')).toBeTruthy();
    expect(screen.getByText('Joined')).toBeTruthy();
  });

  it('sends a name still being typed before going back to the round', async () => {
    const { store, round, onClose } = await setup();
    const seat = round.balls[2];
    await act(async () => fireEvent.changeText(field(seat)!, 'Tyler'));
    await act(async () =>
      fireEvent.press(screen.getAllByRole('button', { name: t().group.inRound.button }).at(-1)!),
    );
    expect(nameOf(store, seat.id)).toBe('Tyler');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('explains adding or removing a player in a sheet', async () => {
    await setup();
    const { lines } = t().help.groupInRound;
    expect(screen.queryByText(lines[0])).toBeNull();
    await act(async () => fireEvent.press(screen.getByLabelText(t().group.inRound.help)));
    expect(screen.getByText(lines[0])).toBeTruthy();
  });
});
