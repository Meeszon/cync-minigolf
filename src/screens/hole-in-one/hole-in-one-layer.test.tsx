import { render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import type { BallDialHandle } from '@/components/dial/ball-dial';
import { providersFor } from '@/testing/providers';

import { HoleInOneLayer } from './hole-in-one-layer';
import { HIO_COPY } from './hole-in-one-view';
import type { MomentLayout } from './moment-plan';
import type { PlayingMoment } from './use-hole-in-one';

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
    hole: 3,
    seat: 0,
    name: 'Alex',
    glyph: '1',
    print: '#C0392B',
    fill: '#E57368',
    aceLine: 'Alex aced hole 3',
    announcement: 'Hole in one',
  },
};

function renderLayer(moment: PlayingMoment) {
  const dial = createRef<BallDialHandle | null>();
  return render(
    <HoleInOneLayer
      moment={moment}
      dial={dial}
      art={null}
      layout={layout}
      roundOver={false}
      onStep={() => {}}
    />,
    { wrapper: providersFor() },
  );
}

describe('HoleInOneLayer, the coupon (the round first hole in one)', () => {
  it('mounts the ticket, the title and the buttons without a MaskedView', async () => {
    await renderLayer(coupon);
    // The ticket is clipped by plain views: one copy for VoiceOver, the one in the hole hidden.
    expect(screen.getByLabelText(`${HIO_COPY.prize}, on the house`)).toBeTruthy();
    expect(screen.getByLabelText(HIO_COPY.title)).toBeTruthy();
    expect(screen.getByLabelText(HIO_COPY.order)).toBeTruthy();
    expect(screen.getByLabelText(HIO_COPY.keepPlaying)).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toContain('RNCMaskedView');
  });
});
