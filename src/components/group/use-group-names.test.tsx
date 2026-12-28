import { act, renderHook } from '@testing-library/react-native';

import type { Ball, Player } from '@/domain';
import type { SendResult } from '@/round';

import { groupRows, ROUND_NAMING, type NamingRules } from './group-rows';
import { useGroupNames } from './use-group-names';

const balls: Ball[] = [
  { id: 'blue', colorName: 'Blue' },
  { id: 'red', colorName: 'Red' },
  { id: 'pink', colorName: 'Pink' },
];

function rowsWith(over: Record<string, Partial<Player>> = {}) {
  const players = balls.map((b) => ({
    ball: b.id,
    name: b.colorName,
    named: false,
    claimed: false,
    ...over[b.id],
  }));
  return groupRows(balls, players, 'blue');
}

async function setup(result: SendResult = { ok: true }) {
  const props = {
    rows: rowsWith({ blue: { claimed: true, named: true, name: 'Sam' } }),
    nameBall: jest.fn(async () => result),
    toast: { show: jest.fn(), hide: jest.fn() },
    rules: undefined as NamingRules | undefined,
    unreachable: "Couldn't reach the round.",
    tooShort: 'Use at least 2 letters.',
  };
  const hook = await renderHook((p: typeof props) => useGroupNames(p), { initialProps: props });
  return { ...hook, props };
}

describe('useGroupNames', () => {
  it('sends a typed name when the field is left', async () => {
    const { result, props } = await setup();
    await act(() => result.current.type('red', ' Tyler '));
    expect(result.current.valueOf(props.rows[1])).toBe(' Tyler ');
    await act(async () => result.current.blur('red'));
    expect(props.nameBall).toHaveBeenCalledWith('red', 'Tyler');
    expect(result.current.typed).toEqual({});
  });

  it('lets two players have the same name', async () => {
    const { result, props } = await setup();
    await act(() => result.current.type('red', 'Sam'));
    await act(async () => result.current.blur('red'));
    expect(props.nameBall).toHaveBeenCalledWith('red', 'Sam');
  });

  it('sends what is still typed when the round is joined, once', async () => {
    const { result, props } = await setup();
    await act(() => result.current.type('pink', 'Jess'));
    let ok = false;
    await act(async () => {
      ok = await result.current.flush();
    });
    expect(ok).toBe(true);
    await act(async () => result.current.blur('pink'));
    expect(props.nameBall).toHaveBeenCalledTimes(1);
  });

  it('says so when a name does not go through', async () => {
    const { result, props } = await setup({ ok: false, reason: 'unreachable' });
    await act(() => result.current.type('pink', 'Jess'));
    let ok = true;
    await act(async () => {
      ok = await result.current.flush();
    });
    expect(ok).toBe(false);
    expect(props.toast.show).toHaveBeenCalledWith(props.unreachable);
  });

  it('holds back joining while a typed name is too short, and keeps it in its field', async () => {
    const { result, props } = await setup();
    await act(() => result.current.type('red', 'P.'));
    await act(async () => result.current.blur('red'));
    expect(result.current.valueOf(props.rows[1])).toBe('P.');
    expect(result.current.refused).toBe(true);
    let ok = true;
    await act(async () => {
      ok = await result.current.flush();
    });
    expect(ok).toBe(false);
    expect(props.nameBall).not.toHaveBeenCalled();
    expect(props.toast.show).toHaveBeenCalledWith(props.tooShort);
  });

  it('drops what was typed in a seat a friend claims meanwhile', async () => {
    const { result, props, rerender } = await setup();
    await act(() => result.current.type('red', 'Tyler'));
    await rerender({
      ...props,
      rows: rowsWith({
        blue: { claimed: true, named: true, name: 'Sam' },
        red: { claimed: true, named: true, name: 'Kaitlyn' },
      }),
    });
    expect(result.current.typed).toEqual({});
  });

  it('offers Next while an empty open seat follows, Done on the last', async () => {
    const { result } = await setup();
    expect(result.current.returnKey('red')).toBe('next');
    expect(result.current.returnKey('pink')).toBe('done');
  });

  it('during the round: renames your own player, and an emptied name sends the colour back', async () => {
    const { result, props, rerender } = await setup();
    await rerender({ ...props, rules: ROUND_NAMING });
    await act(() => result.current.type('blue', 'Samantha'));
    await act(async () => result.current.blur('blue'));
    expect(props.nameBall).toHaveBeenCalledWith('blue', 'Samantha');
    await act(() => result.current.type('blue', ''));
    await act(async () => result.current.blur('blue'));
    expect(props.nameBall).toHaveBeenLastCalledWith('blue', '');
  });
});
