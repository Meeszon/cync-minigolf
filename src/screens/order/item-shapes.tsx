import type { ReactNode } from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Drawn in a 100-unit box, standing on y 92, lit from the left.

const GLASS = 'rgba(255,255,255,0.3)';
const SHADE = 'rgba(0,0,0,0.14)';
const LIGHT = 'rgba(255,255,255,0.45)';

/** The soft highlight every picture has. */
export function Shine({ d, width = 3.5 }: { d: string; width?: number }) {
  return <Path d={d} stroke={LIGHT} strokeWidth={width} strokeLinecap="round" fill="none" />;
}

export function Standing({ width, children }: { width: number; children: ReactNode }) {
  return (
    <>
      <Ellipse cx={50} cy={92} rx={width / 2} ry={3.5} fill="rgba(0,0,0,0.22)" />
      {children}
    </>
  );
}

interface BottleProps {
  color: string;
  cap: string;
  label: string;
  /** On the label. */
  mark: string;
  /** A beer bottle's longer neck. */
  longNeck?: boolean;
}

export function Bottle({ color, cap, label, mark, longNeck = false }: BottleProps) {
  const body = longNeck
    ? 'M45 12h10v22c0 7 10 9 10 20v32q0 6-6 6H41q-6 0-6-6V54c0-11 10-13 10-20Z'
    : 'M44 14h12v10c0 9 10 12 10 23v39q0 6-6 6H40q-6 0-6-6V47c0-11 10-14 10-23Z';
  const left = longNeck ? 35 : 34;
  const width = 100 - left * 2;
  return (
    <Standing width={40}>
      <Path d={body} fill={color} />
      <Rect x={left} y={56} width={width} height={21} fill={label} />
      <Circle cx={50} cy={66.5} r={5.5} fill={mark} />
      <Path d={`M59 55H${left + width}V86q0 6-6 6h-2q2-1 2-6Z`} fill={SHADE} />
      <Rect x={42.5} y={7} width={15} height={8} rx={2.5} fill={cap} />
      <Shine d={longNeck ? 'M40 52v33' : 'M39.5 46v39'} />
    </Standing>
  );
}

/** A straight glass: beer. */
export function Pint({ color, foam }: { color: string; foam: string }) {
  return (
    <Standing width={44}>
      <Path d="M29 18h42l-5 69q-.4 5-5 5H39q-4.6 0-5-5Z" fill={GLASS} />
      <Path d="M31.5 30h37l-4.3 54q-.3 4-4 4H39.8q-3.7 0-4-4Z" fill={color} />
      <Path d="M60 30h8.5l-4.3 54q-.3 4-4 4H56Z" fill={SHADE} />
      <Path
        d="M29 25a8 8 0 0 1 9-9 11 9 0 0 1 19-2 9 8 0 0 1 14 9q1 8-5 8-3 0-5 3-4 4-8 0-2-3-5-3H36q-7 0-7-6Z"
        fill={foam}
      />
      <Shine d="M39 42l2.8 38" />
      <Circle cx={51} cy={70} r={1.6} fill={LIGHT} />
      <Circle cx={55} cy={56} r={1.6} fill={LIGHT} />
      <Circle cx={49} cy={47} r={1.6} fill={LIGHT} />
    </Standing>
  );
}

export function WineGlass({ color }: { color: string }) {
  return (
    <Standing width={34}>
      <Path d="M50 60v29M37 90.5h26" stroke="#E4ECEC" strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M32 10h36c3 18 4 52-18 52S29 28 32 10Z" fill={GLASS} />
      <Path d="M31.5 31h37c.6 15-3.5 28-18.5 28S30.9 46 31.5 31Z" fill={color} />
      <Path d="M60 31h8.5c.6 15-3.5 28-18.5 28 9-5 11-15 10-28Z" fill={SHADE} />
      <Shine d="M36.5 18q-1.5 18 4 29" />
    </Standing>
  );
}

/** A tub or cone of paper with stripes; what is in it comes first, behind it. */
export function Tub({
  color,
  stripe,
  children,
}: {
  color: string;
  stripe: string;
  children: ReactNode;
}) {
  return (
    <Standing width={46}>
      {children}
      <Path d="M25 46h50l-7 42q-.7 4-5 4H37q-4.3 0-5-4Z" fill={color} />
      <Path d="M36 46h9l1.5 46H41ZM55 46h9l-5 46h-5.5Z" fill={stripe} />
      <Path d="M68 46h7l-7 42q-.7 4-5 4h-3Z" fill={SHADE} />
      <Shine d="M31.5 53l4.5 31" />
    </Standing>
  );
}

export function Dots({
  at,
  r,
  fill,
}: {
  at: readonly (readonly [number, number])[];
  r: number;
  fill: string;
}) {
  return (
    <G fill={fill}>
      {at.map(([x, y]) => (
        <Circle key={`${x} ${y}`} cx={x} cy={y} r={r} />
      ))}
    </G>
  );
}
