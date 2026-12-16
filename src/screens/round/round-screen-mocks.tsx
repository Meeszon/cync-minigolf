import { forwardRef, useEffect, useImperativeHandle, type Ref } from 'react';
import { Text } from 'react-native';

// Each round-screen test file points its jest.mock factories here, so they share one instance.
const dialCalls: { kind: 'place' | 'roll' | 'spin' | 'glyphs'; seat: number }[] = [];
const coupon = { waits: false, keptPlaying: 0 };

const FakeDial = forwardRef(function FakeDial(_props: unknown, ref: Ref<unknown>) {
  useImperativeHandle(ref, () => ({
    place: (seat: number) => dialCalls.push({ kind: 'place', seat }),
    roll: (seat: number) => dialCalls.push({ kind: 'roll', seat }),
    spin: (seat: number) => dialCalls.push({ kind: 'spin', seat }),
    glyphs: (seat: number) => dialCalls.push({ kind: 'glyphs', seat }),
  }));
  return null;
});

function FakeLayer({
  handle,
  moment,
  onStep,
}: {
  handle?: Ref<{ keepPlaying: () => boolean }>;
  moment: { id: number; kind: string; content: { ball: string } } | null;
  onStep: (id: number, step: string) => void;
}) {
  const id = moment?.id;
  const waits = coupon.waits && moment?.kind === 'coupon';
  useImperativeHandle(handle, () => ({
    keepPlaying: () => {
      if (id === undefined || !waits) return false;
      coupon.keptPlaying += 1;
      onStep(id, 'back');
      onStep(id, 'passed');
      onStep(id, 'ended');
      return true;
    },
  }));
  useEffect(() => {
    if (id === undefined) return;
    onStep(id, 'started');
    if (waits) {
      onStep(id, 'coupon');
      onStep(id, 'wait');
      return;
    }
    const timer = setTimeout(() => {
      onStep(id, 'passed');
      onStep(id, 'ended');
    }, 100);
    return () => clearTimeout(timer);
  }, [id, onStep, waits]);
  return moment ? <Text>{`Moment: ${moment.kind} for ${moment.content.ball}`}</Text> : null;
}

export const roundMocks = {
  dialCalls,
  coupon,
  ballDial: { BallDial: FakeDial },
  holeInOneLayer: { HoleInOneLayer: FakeLayer },
  haptics: {
    haptics: {
      tick: jest.fn(),
      soft: jest.fn(),
      tap: jest.fn(),
      thud: jest.fn(),
      success: jest.fn(),
      error: jest.fn(),
    },
    roundHaptics: {
      landing: jest.fn(),
      yourTurn: jest.fn(),
      turn: jest.fn(),
      newHole: jest.fn(),
      ballIn: jest.fn(),
      celebrate: jest.fn(),
      stored: jest.fn(),
    },
  },
};
