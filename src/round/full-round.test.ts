// What the product screens do, with no dev tool: join the desk's code, pick, name, go on, wait.

import { createRoundStore } from './round-store';
import { createSimulator, type DeskRound } from './simulator';
import { memoryStorage } from './storage';

const desk: DeskRound = { joinCode: '1234', ballCount: 4, speed: 20, seed: 11 };
const MINUTE = 60_000;

function setup() {
  const { service, controls } = createSimulator({ deskRound: desk });
  const store = createRoundStore({ service, storage: memoryStorage(), rules: { strokeCap: 9 } });
  return { store, controls };
}

async function waitFor(done: () => boolean, limitMs: number) {
  for (let waited = 0; !done(); waited += 1_000) {
    if (waited > limitMs) throw new Error(`still waiting after ${limitMs} ms`);
    await jest.advanceTimersByTimeAsync(1_000);
  }
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('plays a whole round from Join to the balls being returned', async () => {
  const { store } = setup();
  await expect(store.getState().join('1234')).resolves.toBe('joined');

  const ball = store.getState().game!.players[0].ball;
  await expect(store.getState().claimBall(ball)).resolves.toEqual({ ok: true });
  await store.getState().nameBall(ball, 'Kim');
  await store.getState().setEnteredRound(true);

  await waitFor(() => store.getState().game!.status === 'playing', 2 * MINUTE);
  await waitFor(() => store.getState().game!.status === 'ended', 10 * MINUTE);
  expect(store.getState().game!.ballsReturned).toBe(false);
  await waitFor(() => store.getState().game!.ballsReturned, 2 * MINUTE);

  const me = store.getState().game!.players.find((p) => p.ball === ball);
  expect(me).toMatchObject({ name: 'Kim', claimed: true });
});

it('opens a fresh round at the same code once the last one is left', async () => {
  const { store, controls } = setup();
  await store.getState().join('1234');
  await store.getState().claimBall(store.getState().game!.players[0].ball);
  await waitFor(() => store.getState().game?.ballsReturned === true, 15 * MINUTE);

  await store.getState().leave();
  await expect(store.getState().join('1234')).resolves.toBe('joined');
  expect(store.getState().game).toMatchObject({ status: 'notStarted', ballsReturned: false });
  expect(controls.getStatus()).toMatchObject({ playing: false, stepsDone: 0 });
});

it('plays a whole 9-hole round started from the dev tools', async () => {
  const { store, controls } = setup();
  const round = controls.startRound({ seed: 5, ballCount: 3, holes: 9 });
  await store.getState().join(round.joinCode);
  const ball = store.getState().game!.players[0].ball;
  await store.getState().claimBall(ball);
  controls.play(20);

  await waitFor(() => store.getState().game!.status === 'ended', 10 * MINUTE);
  const { game } = store.getState();
  expect(store.getState().round!.course.holes).toHaveLength(9);
  for (const score of game!.scores) expect(score.holesPlayed).toBe(9);
  await waitFor(() => store.getState().game!.ballsReturned, 2 * MINUTE);
});
