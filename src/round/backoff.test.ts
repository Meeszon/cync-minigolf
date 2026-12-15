import { RECONNECT, backoffDelay } from './backoff';

describe('backoffDelay', () => {
  it('doubles each try up to the cap', () => {
    const full = () => 1;
    expect([1, 2, 3, 4, 5, 6].map((n) => backoffDelay(n, full))).toEqual([
      1000,
      2000,
      4000,
      8000,
      RECONNECT.max,
      RECONNECT.max,
    ]);
  });

  it('waits at least half its step', () => {
    expect(backoffDelay(3, () => 0)).toBe(2000);
  });
});
