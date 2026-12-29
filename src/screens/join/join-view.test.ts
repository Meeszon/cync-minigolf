import {
  canRetry,
  completedCode,
  initialJoinState,
  joinReducer,
  type JoinAction,
} from './join-view';

const run = (...actions: JoinAction[]) => actions.reduce(joinReducer, initialJoinState);
const digits = (code: string): JoinAction[] =>
  code.split('').map((digit) => ({ type: 'digit', digit }));

describe('joinReducer', () => {
  it('starts on the camera window, camera off', () => {
    expect(initialJoinState).toMatchObject({ mode: 'scan', cameraOn: false, value: '' });
  });

  it('takes digits only while typing', () => {
    expect(run(...digits('12')).value).toBe('');
    expect(run({ type: 'openCode' }, ...digits('12')).value).toBe('12');
  });

  it('is busy once the fourth digit is in, and takes no more', () => {
    const full = run({ type: 'openCode' }, ...digits('48219'));
    expect(full).toMatchObject({ value: '4821', busy: true });
    expect(joinReducer(full, { type: 'delete' })).toBe(full);
    expect(joinReducer(full, { type: 'closeCode' })).toBe(full);
  });

  it('reports the code the last digit completes, once', () => {
    const three = run({ type: 'openCode' }, ...digits('482'));
    const four = joinReducer(three, { type: 'digit', digit: '1' });
    expect(completedCode(three, four)).toBe('4821');
    expect(completedCode(four, joinReducer(four, { type: 'digit', digit: '5' }))).toBeNull();
  });

  it('deletes the last digit', () => {
    expect(run({ type: 'openCode' }, ...digits('48'), { type: 'delete' }).value).toBe('4');
  });

  it('shakes and shows the error on a wrong code, then empties the boxes', () => {
    const wrong = run({ type: 'openCode' }, ...digits('1111'), {
      type: 'verdict',
      result: 'wrongCode',
    });
    expect(wrong).toMatchObject({ error: 'wrongCode', shakeCount: 1, busy: true });

    const cleared = joinReducer(wrong, { type: 'reset' });
    expect(cleared).toMatchObject({ value: '', busy: false, error: 'wrongCode' });
    expect(joinReducer(cleared, { type: 'digit', digit: '4' }).error).toBeNull();
  });

  it('does not shake when the round service is unreachable', () => {
    const state = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'unreachable',
    });
    expect(state).toMatchObject({ error: 'unreachable', shakeCount: 0 });
  });

  it('keeps a typed code the round could not be reached with, to try again', () => {
    const state = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'unreachable',
    });
    expect(state).toMatchObject({ value: '4821', busy: false });
    expect(canRetry(state)).toBe(true);
    expect(joinReducer(state, { type: 'retry' })).toMatchObject({
      value: '4821',
      busy: true,
      error: null,
    });
  });

  it('only retries a code that could not reach the round', () => {
    const wrong = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'wrongCode',
    });
    expect(canRetry(wrong)).toBe(false);
    expect(joinReducer(wrong, { type: 'retry' })).toBe(wrong);
  });

  it('is done once the code is right: nothing else is taken', () => {
    const accepted = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'joined',
    });
    expect(accepted.accepted).toBe(true);
    expect(joinReducer(accepted, { type: 'reset' })).toBe(accepted);
    expect(joinReducer(accepted, { type: 'closeCode' })).toBe(accepted);
  });

  it('turns the camera off for typing, and it stays off back on the window', () => {
    const typing = run({ type: 'cameraOn' }, { type: 'openCode' });
    expect(typing.cameraOn).toBe(false);
    expect(joinReducer(typing, { type: 'closeCode' }).cameraOn).toBe(false);
  });

  it('turns the camera off when asked', () => {
    expect(run({ type: 'cameraOn' }, { type: 'cameraOff' }).cameraOn).toBe(false);
    expect(joinReducer(initialJoinState, { type: 'cameraOff' })).toBe(initialJoinState);
  });

  it('closes the pad back to the camera and empties the boxes', () => {
    const state = run({ type: 'openCode' }, ...digits('48'), { type: 'closeCode' });
    expect(state).toMatchObject({ mode: 'scan', value: '' });
  });

  it('scans only with the camera on, and locks on the QR', () => {
    expect(run({ type: 'scanned' })).toBe(initialJoinState);
    const locked = run({ type: 'cameraOn' }, { type: 'scanned' });
    expect(locked).toMatchObject({ locked: true, busy: true });
    expect(joinReducer(locked, { type: 'openCode' })).toBe(locked);
    expect(joinReducer(locked, { type: 'scanTyped', value: '48' }).value).toBe('48');
  });

  it('takes a link without the camera, but not while typing', () => {
    expect(run({ type: 'linked' })).toMatchObject({ locked: true, busy: true, cameraOn: false });
    expect(run({ type: 'cameraOn' }, { type: 'linked' }).cameraOn).toBe(false);
    const typing = run({ type: 'openCode' });
    expect(joinReducer(typing, { type: 'linked' })).toBe(typing);
  });

  const unreachableLink = run(
    { type: 'linked' },
    { type: 'scanTyped', value: '4821' },
    { type: 'verdict', result: 'unreachable' },
  );

  it('keeps a scanned or linked code it could not reach the round with, as a typed one', () => {
    expect(unreachableLink).toMatchObject({ mode: 'code', value: '4821', busy: false });
    expect(canRetry(unreachableLink)).toBe(true);
    expect(joinReducer(unreachableLink, { type: 'closeCode' })).toMatchObject({
      mode: 'scan',
      locked: false,
      value: '',
    });
  });

  it('takes a new link while a code waits to be tried again', () => {
    expect(joinReducer(unreachableLink, { type: 'linked' })).toMatchObject({
      mode: 'scan',
      busy: true,
      value: '',
    });
  });

  it('has nothing to try again for a QR without a code', () => {
    const state = run(
      { type: 'cameraOn' },
      { type: 'scanned' },
      { type: 'verdict', result: 'unreachable' },
    );
    expect(state.mode).toBe('scan');
    expect(canRetry(state)).toBe(false);
  });

  it('unlocks after a wrong scan', () => {
    const state = run(
      { type: 'cameraOn' },
      { type: 'scanned' },
      { type: 'scanTyped', value: '1111' },
      { type: 'verdict', result: 'wrongCode' },
      { type: 'reset' },
    );
    expect(state).toMatchObject({ locked: false, busy: false, value: '', shakeCount: 1 });
  });
});
