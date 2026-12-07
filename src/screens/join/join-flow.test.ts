import { completedCode, initialJoinFlow, joinFlow, type JoinFlowAction } from './join-flow';

const run = (...actions: JoinFlowAction[]) => actions.reduce(joinFlow, initialJoinFlow);
const digits = (code: string): JoinFlowAction[] =>
  code.split('').map((digit) => ({ type: 'digit', digit }));

describe('joinFlow', () => {
  it('starts on the camera window, camera off', () => {
    expect(initialJoinFlow).toMatchObject({ mode: 'scan', cameraOn: false, value: '' });
  });

  it('takes digits only while typing', () => {
    expect(run(...digits('12')).value).toBe('');
    expect(run({ type: 'openCode' }, ...digits('12')).value).toBe('12');
  });

  it('is busy once the fourth digit is in, and takes no more', () => {
    const full = run({ type: 'openCode' }, ...digits('48219'));
    expect(full).toMatchObject({ value: '4821', busy: true });
    expect(joinFlow(full, { type: 'delete' })).toBe(full);
    expect(joinFlow(full, { type: 'closeCode' })).toBe(full);
  });

  it('reports the code the last digit completes, once', () => {
    const three = run({ type: 'openCode' }, ...digits('482'));
    const four = joinFlow(three, { type: 'digit', digit: '1' });
    expect(completedCode(three, four)).toBe('4821');
    expect(completedCode(four, joinFlow(four, { type: 'digit', digit: '5' }))).toBeNull();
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

    const cleared = joinFlow(wrong, { type: 'reset' });
    expect(cleared).toMatchObject({ value: '', busy: false, error: 'wrongCode' });
    // The next digit takes the error away.
    expect(joinFlow(cleared, { type: 'digit', digit: '4' }).error).toBeNull();
  });

  it('does not shake when the round service is unreachable', () => {
    const state = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'unreachable',
    });
    expect(state).toMatchObject({ error: 'unreachable', shakeCount: 0 });
  });

  it('is done once the code is right: nothing else is taken', () => {
    const accepted = run({ type: 'openCode' }, ...digits('4821'), {
      type: 'verdict',
      result: 'joined',
    });
    expect(accepted.accepted).toBe(true);
    expect(joinFlow(accepted, { type: 'reset' })).toBe(accepted);
    expect(joinFlow(accepted, { type: 'closeCode' })).toBe(accepted);
  });

  it('turns the camera off for typing, and it stays off back on the window', () => {
    const typing = run({ type: 'cameraOn' }, { type: 'openCode' });
    expect(typing.cameraOn).toBe(false);
    expect(joinFlow(typing, { type: 'closeCode' }).cameraOn).toBe(false);
  });

  it('turns the camera off when asked', () => {
    expect(run({ type: 'cameraOn' }, { type: 'cameraOff' }).cameraOn).toBe(false);
    expect(joinFlow(initialJoinFlow, { type: 'cameraOff' })).toBe(initialJoinFlow);
  });

  it('closes the pad back to the camera and empties the boxes', () => {
    const state = run({ type: 'openCode' }, ...digits('48'), { type: 'closeCode' });
    expect(state).toMatchObject({ mode: 'scan', value: '' });
  });

  it('scans only with the camera on, and locks on the QR', () => {
    expect(run({ type: 'scanned' })).toBe(initialJoinFlow);
    const locked = run({ type: 'cameraOn' }, { type: 'scanned' });
    expect(locked).toMatchObject({ locked: true, busy: true });
    // The boxes can't be opened while a scanned code is checked.
    expect(joinFlow(locked, { type: 'openCode' })).toBe(locked);
    expect(joinFlow(locked, { type: 'scanTyped', value: '48' }).value).toBe('48');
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
