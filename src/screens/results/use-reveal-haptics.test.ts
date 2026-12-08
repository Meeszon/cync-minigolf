import { haptics } from '@/components/motion';

import { revealHaptics } from './use-reveal-haptics';

jest.mock('@/components/motion', () => ({ haptics: { soft: jest.fn(), success: jest.fn() } }));

describe('revealHaptics', () => {
  beforeEach(() => jest.clearAllMocks());

  it("plays the reveal's haptics as its parts land", () => {
    const reveal = revealHaptics().start();
    reveal.soft();
    reveal.success();
    expect(haptics.soft).toHaveBeenCalledTimes(1);
    expect(haptics.success).toHaveBeenCalledTimes(1);
  });

  it('plays none once stopped (another step, Share or Home)', () => {
    const run = revealHaptics();
    const reveal = run.start();
    run.stop();
    reveal.soft();
    reveal.success();
    expect(haptics.soft).not.toHaveBeenCalled();
    expect(haptics.success).not.toHaveBeenCalled();
  });

  it('plays only the latest reveal of a replay', () => {
    const run = revealHaptics();
    const first = run.start();
    const second = run.start();
    first.success();
    second.success();
    expect(haptics.success).toHaveBeenCalledTimes(1);
  });
});
