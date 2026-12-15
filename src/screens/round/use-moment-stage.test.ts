import { renderHook } from '@testing-library/react-native';

import type { MomentStep } from '@/screens/hole-in-one/use-hole-in-one';

import { useMomentStage } from './use-moment-stage';

const stage = async (step: MomentStep | null) =>
  (await renderHook(() => useMomentStage(step))).result.current;

describe('useMomentStage', () => {
  it('takes the nav away for the coupon, and gives it back for Keep playing', async () => {
    expect(await stage('wait')).toMatchObject({ couponTakeover: true, navAway: true });
    expect(await stage('back')).toMatchObject({ couponTakeover: false, navAway: false });
  });

  it('keeps the nav away after Order your drink: Order’s own fades in over it', async () => {
    expect(await stage('ordered')).toMatchObject({ couponTakeover: false, navAway: true });
    expect(await stage('passed')).toMatchObject({ navAway: false });
  });
});
