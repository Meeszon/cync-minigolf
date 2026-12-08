import { render } from '@testing-library/react-native';
import { makeMutable } from 'react-native-reanimated';

import { copyPose, restingPose, type BallArt, type BallPose } from '@/components/ball';
import { providersFor } from '@/testing/providers';

import { MomentCanvas } from './moment-canvas';
import { ballAt, type MomentKind, type MomentLayout } from './moment-plan';

// Skia is native: stand-ins that record what each node is given.
const drawn: { type: string; props: Record<string, unknown> }[] = [];
jest.mock('@shopify/react-native-skia', () => {
  const React = jest.requireActual('react');
  const node = (type: string) =>
    function SkiaNode({ children, ...props }: Record<string, unknown> & { children?: unknown }) {
      drawn.push({ type, props });
      return React.createElement(React.Fragment, null, children);
    };
  return {
    BlurMask: node('BlurMask'),
    Canvas: node('Canvas'),
    Circle: node('Circle'),
    Group: node('Group'),
    ImageShader: node('ImageShader'),
    Oval: node('Oval'),
    RadialGradient: node('RadialGradient'),
    Rect: node('Rect'),
    Shader: node('Shader'),
    FilterMode: { Nearest: 0, Linear: 1 },
    MipmapMode: { None: 0, Linear: 1 },
    vec: (x: number, y: number) => ({ x, y }),
  };
});
jest.mock('@/components/ball/glyphs', () => ({ glyphPrint: () => null }));

const layout: MomentLayout = {
  ballX: 187.5,
  ballY: 420,
  radius: 37,
  couponY: 333,
  orderX: 60,
  orderY: 740,
};
const art = {
  effect: {},
  cupEffect: {},
  dimples: {},
  print: {},
  seatPrint: {},
  cupEdge: '#296B38',
  cupLip: 'rgba(150,220,160,0.35)',
} as unknown as BallArt;
const content = {
  ball: 'red',
  hole: 3,
  seat: 0,
  name: 'Alex',
  glyph: '1',
  print: '#C0392B',
  fill: '#E57368',
  aceLine: 'Alex aced hole 3',
  announcement: 'Hole in one',
};

const valueOf = (v: unknown) =>
  v !== null && typeof v === 'object' && 'value' in v ? (v as { value: unknown }).value : v;

/** Every number in a prop, however deep. */
function numbers(v: unknown): number[] {
  const x = valueOf(v);
  if (typeof x === 'number') return [x];
  if (Array.isArray(x)) return x.flatMap(numbers);
  if (x !== null && typeof x === 'object') return Object.values(x).flatMap(numbers);
  return [];
}

/** The pose the clock has written half a second in: the dial's ball, the hole open under it. */
function poseAt(kind: MomentKind, t: number): BallPose {
  const dial = restingPose(layout.ballX, layout.ballY, layout.radius * 2, { restPitch: 0.35 });
  const p = copyPose(dial, restingPose(-1000, -1000, layout.radius * 2, { restPitch: 0.35 }));
  const b = ballAt(kind, false, t);
  return { ...p, hole: b.hole, sink: b.sink, turnX: 1, turnAngle: b.look, opacity: b.opacity };
}

describe.each(['later', 'coupon'] as const)('MomentCanvas, %s', (kind) => {
  beforeEach(async () => {
    drawn.length = 0;
    await render(
      <MomentCanvas
        clock={makeMutable(0.5)}
        backAt={makeMutable(-1)}
        reduced={false}
        active
        handed={makeMutable(true)}
        pose={makeMutable(poseAt(kind, 0.5))}
        kind={kind}
        layout={layout}
        art={art}
        content={content}
        width={375}
        height={812}
      />,
      { wrapper: providersFor() },
    );
  });

  it('fills the screen and draws the lent ball with its cup', () => {
    const canvas = drawn.find((d) => d.type === 'Canvas');
    expect(canvas?.props.style).toMatchObject({ top: 0, left: 0, right: 0, bottom: 0 });
    const shaders = drawn.filter((d) => d.type === 'Shader');
    expect(shaders.map((s) => s.props.source)).toEqual([art.cupEffect, art.effect]);
  });

  it('gives every node finite numbers, with the hole open under the ball', () => {
    for (const d of drawn) {
      for (const n of Object.values(d.props).flatMap(numbers))
        expect(Number.isFinite(n)).toBe(true);
    }
    const [cup, ball] = drawn.filter((d) => d.type === 'Shader');
    const cupUniforms = valueOf(cup.props.uniforms) as { scale: number; radius: number };
    expect(cupUniforms.scale).toBeGreaterThan(0.9);
    expect(cupUniforms.radius).toBe(layout.radius);
    const ballUniforms = valueOf(ball.props.uniforms) as { opacity: number; hole: number };
    expect(ballUniforms.opacity).toBe(1);
    expect(ballUniforms.hole).toBeGreaterThan(1);
    const cupRect = drawn.filter((d) => d.type === 'Rect').map((d) => valueOf(d.props.rect));
    expect(cupRect).toContainEqual(
      expect.objectContaining({ width: expect.any(Number), height: expect.any(Number) }),
    );
    const rect = cupRect.find((r) => r) as { width: number; height: number; x: number; y: number };
    expect(rect.width).toBeGreaterThan(layout.radius * 2);
    expect(rect.x).toBeLessThan(layout.ballX);
    expect(rect.y + rect.height).toBeGreaterThan(layout.ballY);
  });
});

describe('MomentCanvas between moments', () => {
  // A stroke, then the cup: the dial's ball is already still, so the clock starts a frame or two
  // after the moment arrives. Its ball and ripples must already be on the canvas by then.
  it('has the ball, its cup and the ripples mounted before a moment comes in', async () => {
    drawn.length = 0;
    const props = {
      clock: makeMutable(-1),
      backAt: makeMutable(-1),
      reduced: false,
      handed: makeMutable(false),
      pose: makeMutable(restingPose(-1000, -1000, layout.radius * 2, { restPitch: 0.35 })),
      kind: 'later' as const,
      layout,
      art,
      width: 375,
      height: 812,
    };
    const { rerender } = await render(
      <MomentCanvas {...props} active={false} content={undefined} />,
      { wrapper: providersFor() },
    );
    const before = drawn.map((d) => d.type);
    expect(before.filter((t) => t === 'Shader')).toHaveLength(2);
    expect(before.filter((t) => t === 'Oval')).toHaveLength(2);

    drawn.length = 0;
    await rerender(<MomentCanvas {...props} active content={content} />);
    expect(drawn.map((d) => d.type)).toEqual(before);
  });
});
