import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import { t } from '@/copy';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { roundHaptics } from '@/components/motion/haptics';
import { ticketView } from '@/order/coupon-view';
import { providersFor } from '@/testing/providers';

import { HoleInOneLayer } from './hole-in-one-layer';
import type { MomentLayout } from './moment-plan';
import type { PlayingMoment } from './use-hole-in-one';
import type { MomentStepHandler } from './use-moment-run';

// Skia (the dim, the ball, the ripples) is native: stand-ins that draw nothing.
jest.mock('@shopify/react-native-skia', () => {
  const Nothing = () => null;
  return {
    BlurMask: Nothing,
    Canvas: Nothing,
    Circle: Nothing,
    Group: Nothing,
    Oval: Nothing,
    Rect: Nothing,
  };
});
// MaskedView is a legacy (Paper) component that runs only through the New Architecture's interop
// layer; mounted for the coupon it closed Expo Go on the phone (DECISIONS: Hole in one after the
// first phone check). Rendering it here fails the test.
jest.mock('@react-native-masked-view/masked-view', () => () => {
  throw new Error('No MaskedView in the Hole in one moment: it crashes Expo Go.');
});
jest.mock('@/components/ball', () => {
  const pose = jest.requireActual('@/components/ball/pose');
  return { ...pose, Ball: () => null, glyphPrint: () => null };
});
jest.mock('@/components/dial/ball-dial', () => ({ DIAL_PITCH: 0, DIAL_PRINT_SCALE: 1 }));
jest.mock('@/components/motion/haptics', () => ({
  roundHaptics: { ballIn: jest.fn(), celebrate: jest.fn(), stored: jest.fn() },
}));

const layout: MomentLayout = {
  ballX: 187.5,
  ballY: 420.3,
  radius: 37,
  couponY: 333,
  orderX: 60,
  orderY: 740,
};

const coupon: PlayingMoment = {
  id: 1,
  kind: 'coupon',
  content: {
    ball: 'red',
    seat: 0,
    print: '#C0392B',
    fill: '#E57368',
    aceLine: 'Alex aced hole 3',
    announcement: 'Hole in one',
  },
};

function renderLayer(
  moment: PlayingMoment,
  { onStep = () => {}, onOrder }: { onStep?: MomentStepHandler; onOrder?: () => void } = {},
) {
  const dial = createRef<BallDialHandle | null>();
  return render(
    <HoleInOneLayer
      moment={moment}
      dial={dial}
      art={null}
      layout={layout}
      roundOver={false}
      onStep={onStep}
      onOrder={onOrder}
    />,
    { wrapper: providersFor() },
  );
}

const playFor = (seconds: number) =>
  act(async () => {
    jest.advanceTimersByTime(seconds * 1000);
  });

describe('HoleInOneLayer, the coupon (the round first hole in one)', () => {
  it('mounts the ticket, the title and the buttons without a MaskedView', async () => {
    await renderLayer(coupon);
    // The ticket is clipped by plain views: one copy for VoiceOver, the one in the hole hidden.
    expect(screen.getByLabelText(ticketView(null).label)).toBeTruthy();
    expect(screen.getByText(t().round.holeInOne.sub)).toBeTruthy();
    expect(screen.getByLabelText(t().round.holeInOne.title)).toBeTruthy();
    expect(screen.getByLabelText(t().round.holeInOne.order)).toBeTruthy();
    expect(screen.getByLabelText(t().round.holeInOne.keepPlaying)).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toContain('RNCMaskedView');
  });
});

describe('HoleInOneLayer, after a coupon button', () => {
  let steps: string[];
  let onOrder: jest.Mock;
  const record: MomentStepHandler = (_id, step) => {
    steps.push(step);
  };

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    steps = [];
    onOrder = jest.fn(() => steps.push('Order opens'));
    await renderLayer(coupon, { onStep: record, onOrder });
    await playFor(3);
    expect(steps).toContain('wait');
  });

  // Unmounted while the timers are still fake, so the frame callback goes with this test.
  afterEach(async () => {
    await act(async () => screen.unmount());
    await playFor(0.1);
    jest.useRealTimers();
  });

  it('Order your drink opens Order at once: no flight to the tab, no put-away tap', async () => {
    await fireEvent.press(screen.getByRole('button', { name: t().round.holeInOne.order }));
    expect(steps.slice(-2)).toEqual(['ordered', 'Order opens']);

    await playFor(1);
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(roundHaptics.stored).not.toHaveBeenCalled();
  });

  it('Keep playing drops the ticket into the Order tab, with its tap as it lands', async () => {
    await fireEvent.press(screen.getByRole('button', { name: t().round.holeInOne.keepPlaying }));
    expect(steps.at(-1)).toBe('back');

    await playFor(1);
    expect(steps).toContain('dropped');
    expect(roundHaptics.stored).toHaveBeenCalledTimes(1);
    expect(onOrder).not.toHaveBeenCalled();
  });
});
