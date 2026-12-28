import { act, renderHook } from '@testing-library/react-native';

import { t } from '@/copy';
import type { Ball, Player } from '@/domain';
import type { SendResult } from '@/round';

import { initialPickState, seatsFor, type PickState } from './pick-ball-view';
import { PICK_TIMING, usePickBall } from './use-pick-ball';

const balls: Ball[] = [
  { id: 'blue', colorName: 'Blue' },
  { id: 'red', colorName: 'Red' },
];

function players(over: Record<string, Partial<Player>> = {}): Player[] {
  return balls.map((b) => ({
    ball: b.id,
    name: b.colorName,
    named: false,
    claimed: false,
    ...over[b.id],
  }));
}

async function setup(options: {
  claim?: SendResult;
  name?: SendResult;
  players?: Player[];
  claimedBall?: string | null;
  initial?: PickState;
  flush?: boolean;
}) {
  const ps = options.players ?? players();
  const props = {
    seats: seatsFor(balls, ps, options.claimedBall ?? null),
    players: ps,
    claimBall: jest.fn(async () => options.claim ?? ({ ok: true } as const)),
    releaseBall: jest.fn(async () => ({ ok: true }) as const),
    nameBall: jest.fn(async () => options.name ?? ({ ok: true } as const)),
    hero: {
      rise: jest.fn(),
      back: jest.fn(),
      toSeat: jest.fn(),
      fromSeat: jest.fn(),
      settle: jest.fn(),
    },
    toast: { show: jest.fn(), hide: jest.fn() },
    initial: options.initial ?? initialPickState,
    flushNames: jest.fn(async () => options.flush ?? true),
    onLeave: jest.fn(),
    onJoin: jest.fn(),
    reduceMotion: false,
  };
  const hook = await renderHook((p: typeof props) => usePickBall(p), { initialProps: props });
  return { ...hook, props };
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('usePickBall', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('asks for a ball when none is picked', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.confirm());
    expect(props.toast.show).toHaveBeenCalledWith(t().pickBall.noPick);
    expect(props.claimBall).not.toHaveBeenCalled();
  });

  it('claims the picked ball, rises, and lands on Your name', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('red'));
    expect(result.current.picked).toBe('red');
    await act(() => result.current.confirm());
    expect(props.claimBall).toHaveBeenCalledWith('red');
    expect(props.hero.rise).toHaveBeenCalledWith('red');
    expect(result.current.state.phase).toBe('rising');
    await wait(PICK_TIMING.landed);
    expect(result.current.state.phase).toBe('name');
  });

  it('stays on Pick your ball and says so when another phone got the ball first', async () => {
    const { result, props } = await setup({ claim: { ok: false, reason: 'ballTaken' } });
    await act(() => result.current.tapSeat('red'));
    await act(() => result.current.confirm());
    expect(props.hero.rise).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({ phase: 'pick', selected: null });
    expect(props.toast.show).toHaveBeenCalledWith(
      'Someone just took the red ball. Check the logo color on yours.',
    );
  });

  it('does not pick a ball another phone has', async () => {
    const { result, props } = await setup({
      players: players({ red: { claimed: true, named: true, name: 'Mike' } }),
    });
    await act(() => result.current.tapSeat('red'));
    expect(props.toast.show).toHaveBeenCalledWith(
      'Mike has the red ball. Ask them to swap if it is yours.',
    );
    expect(result.current.picked).toBe('blue');
  });

  it('rises without claiming again when this phone already has the ball', async () => {
    const ps = players({ red: { claimed: true, named: true, name: 'Robin' } });
    const { result, props } = await setup({ players: ps, claimedBall: 'red' });
    expect(result.current.picked).toBe('red');
    await act(() => result.current.confirm());
    expect(props.claimBall).not.toHaveBeenCalled();
    expect(result.current.state.name).toBe('Robin');
  });

  it('lets go of the ball it holds when another one is picked', async () => {
    const ps = players({ red: { claimed: true } });
    const { result, props } = await setup({ players: ps, claimedBall: 'red' });
    await act(() => result.current.tapSeat('blue'));
    expect(result.current.picked).toBe('blue');
    await act(() => result.current.confirm());
    expect(props.releaseBall).toHaveBeenCalledWith('red');
    expect(props.claimBall).toHaveBeenCalledWith('blue');
  });

  it('does not go on without a name, and points at the field', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.typeName('   '));
    await act(() => result.current.continueOn());
    expect(props.nameBall).not.toHaveBeenCalled();
    expect(props.hero.toSeat).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({
      phase: 'name',
      nameError: 'empty',
      shakeCount: 1,
    });
    await act(() => result.current.typeName('P.'));
    await act(() => result.current.continueOn());
    expect(props.nameBall).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({ phase: 'name', nameError: 'tooShort' });
  });

  it('sends a typed name trimmed', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.typeName(' Sam '));
    await act(() => result.current.continueOn());
    expect(props.nameBall).toHaveBeenCalledWith('blue', 'Sam');
  });

  it('stays on Your name when the name does not go through', async () => {
    const { result, props } = await setup({ name: { ok: false, reason: 'unreachable' } });
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.typeName('Sam'));
    await act(() => result.current.continueOn());
    expect(props.hero.toSeat).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe('name');
    expect(props.toast.show).toHaveBeenCalledWith(t().error.unreachable);
  });

  it('rewinds to Pick your ball on Back, releasing the ball, and leaves from there', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.back());
    expect(props.hero.back).toHaveBeenCalledWith('blue');
    expect(props.releaseBall).toHaveBeenCalledWith('blue');
    expect(props.onLeave).not.toHaveBeenCalled();
    await wait(PICK_TIMING.returned);
    expect(result.current.state.phase).toBe('pick');
    expect(result.current.picked).toBe('blue');
    await act(() => result.current.tapSeat('red'));
    expect(result.current.picked).toBe('red');
    await act(() => result.current.back());
    expect(props.onLeave).toHaveBeenCalledTimes(1);
  });

  it('rolls the ball into your seat on Your group once the name is in', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.typeName('Sam'));
    await act(() => result.current.continueOn());
    expect(props.hero.toSeat).toHaveBeenCalledWith('blue');
    expect(result.current.state.phase).toBe('seating');
    await wait(PICK_TIMING.seated);
    expect(result.current.state.phase).toBe('group');
  });

  it('joins once seated when Join the round is tapped while the ball rolls to its seat', async () => {
    const { result, props } = await setup({});
    await act(() => result.current.tapSeat('blue'));
    await act(() => result.current.confirm());
    await wait(PICK_TIMING.landed);
    await act(() => result.current.typeName('Sam'));
    await act(() => result.current.continueOn());
    await act(() => result.current.join());
    expect(props.onJoin).not.toHaveBeenCalled();
    await wait(PICK_TIMING.seated);
    expect(props.onJoin).toHaveBeenCalledTimes(1);
  });

  it('opens on Your name with the claimed ball, and Back still lets it go', async () => {
    const ps = players({ blue: { claimed: true } });
    const initial = { ...initialPickState, phase: 'name' as const, selected: 'blue' };
    const { result, props } = await setup({ players: ps, claimedBall: 'blue', initial });
    expect(props.hero.settle).toHaveBeenCalledWith('blue');
    await act(() => result.current.back());
    expect(props.releaseBall).toHaveBeenCalledWith('blue');
  });

  it('goes back up to Your name from Your group, keeping the ball', async () => {
    const ps = players({ blue: { claimed: true, named: true, name: 'Sam' } });
    const initial = { ...initialPickState, phase: 'group' as const, selected: 'blue', name: 'Sam' };
    const { result, props } = await setup({ players: ps, claimedBall: 'blue', initial });
    await act(() => result.current.back());
    expect(props.hero.fromSeat).toHaveBeenCalledWith('blue');
    expect(props.releaseBall).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe('unseating');
    await wait(PICK_TIMING.unseated);
    expect(result.current.state).toMatchObject({ phase: 'name', name: 'Sam' });
  });

  it('joins the round once the names typed on Your group are sent', async () => {
    const ps = players({ blue: { claimed: true, named: true, name: 'Sam' } });
    const initial = { ...initialPickState, phase: 'group' as const, selected: 'blue', name: 'Sam' };
    const { result, props } = await setup({ players: ps, claimedBall: 'blue', initial });
    await act(() => result.current.join());
    expect(props.flushNames).toHaveBeenCalled();
    expect(props.onJoin).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe('group');
  });

  it('stays on Your group when a typed name is turned down', async () => {
    const ps = players({ blue: { claimed: true, named: true, name: 'Sam' } });
    const initial = { ...initialPickState, phase: 'group' as const, selected: 'blue', name: 'Sam' };
    const { result, props } = await setup({
      players: ps,
      claimedBall: 'blue',
      initial,
      flush: false,
    });
    await act(() => result.current.join());
    expect(props.onJoin).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe('group');
  });
});
