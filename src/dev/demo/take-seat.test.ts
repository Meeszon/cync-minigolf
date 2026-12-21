import { createRoundStore } from '@/round';
import { memoryStorage } from '@/round/storage';
import { setupSimulator } from '@/round/testing/simulator-setup';

import { takeSeat } from './take-seat';

describe('taking a seat from the console', () => {
  it('claims the first open ball and enters the round, with no names filled', async () => {
    const { service, controls, round } = setupSimulator({ ballCount: 4 });
    const [first, second] = round.balls.map((b) => b.id);
    controls.simulatePhoneJoin(undefined, first);
    const rounds = createRoundStore({ service, storage: memoryStorage(), rules: { strokeCap: 9 } });
    await rounds.getState().join(round.joinCode);

    await expect(takeSeat(rounds)).resolves.toBe(true);

    const { claimedBall, enteredRound, game } = rounds.getState();
    expect({ claimedBall, enteredRound }).toEqual({ claimedBall: second, enteredRound: true });
    expect(game!.players.map((p) => p.named)).toEqual([true, false, false, false]);
  });
});
