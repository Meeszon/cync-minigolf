import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

// 24-unit box, round caps and joins; each keeps the stroke width the design gives it.
const icons = {
  back: { stroke: 2.2, body: <Path d="M15 6l-6 6 6 6" /> },
  camera: {
    stroke: 1.75,
    body: (
      <>
        <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
        <Circle cx={12} cy={13} r={3} />
      </>
    ),
  },
  scanQr: {
    stroke: 1.75,
    body: (
      <>
        <Path d="M17 12v4a1 1 0 0 1-1 1h-4" />
        <Path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <Path d="M17 8V7" />
        <Path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <Path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <Path d="M7 17h.01" />
        <Path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        <Rect x={7} y={7} width={5} height={5} rx={1} />
      </>
    ),
  },
  delete: {
    stroke: 1.75,
    body: (
      <>
        <Path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z" />
        <Path d="m12 9 6 6" />
        <Path d="m18 9-6 6" />
      </>
    ),
  },
  order: {
    stroke: 2,
    body: (
      <>
        <Path d="m15 11-1 9" />
        <Path d="m19 11-4-7" />
        <Path d="M2 11h20" />
        <Path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4" />
        <Path d="M4.5 15.5h15" />
        <Path d="m5 11 4-7" />
        <Path d="m9 11 1 9" />
      </>
    ),
  },
  pen: {
    stroke: 2,
    body: (
      <>
        <Path d="M12 20h9" />
        <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
  },
  stats: {
    stroke: 2,
    body: (
      <>
        <Line x1={18} x2={18} y1={20} y2={10} />
        <Line x1={12} x2={12} y1={20} y2={4} />
        <Line x1={6} x2={6} y1={20} y2={14} />
      </>
    ),
  },
  listOrdered: {
    stroke: 2,
    body: (
      <>
        <Path d="M11 5h10" />
        <Path d="M11 12h10" />
        <Path d="M11 19h10" />
        <Path d="M4 4h1v5" />
        <Path d="M4 9h2" />
        <Path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02" />
      </>
    ),
  },
  diff: {
    stroke: 2.22,
    body: (
      <>
        <Path d="M12 3v14" />
        <Path d="M5 10h14" />
        <Path d="M5 21h14" />
      </>
    ),
  },
  group: {
    stroke: 2,
    body: (
      <>
        <Path d="M18 21a8 8 0 0 0-16 0" />
        <Circle cx={10} cy={8} r={5} />
        <Path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />
      </>
    ),
  },
  fixScore: {
    stroke: 2,
    body: (
      <>
        <Path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <Path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
      </>
    ),
  },
  flag: {
    stroke: 2,
    body: (
      <Path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528" />
    ),
  },
  /** Lucide's land-plot (a course: a flag on its ground), at the `question` mark's weight. */
  course: {
    stroke: 2.2,
    body: (
      <>
        <Path d="m12 8 6-3-6-3v10" />
        <Path d="m8 11.99-5.5 3.14a1 1 0 0 0 0 1.74l8.5 4.86a2 2 0 0 0 2 0l8.5-4.86a1 1 0 0 0 0-1.74L16 12" />
        <Path d="m6.49 12.85 11.02 6.3" />
        <Path d="M17.51 12.85 6.5 19.15" />
      </>
    ),
  },
  chevronDown: { stroke: 2.4, body: <Path d="M6 9l6 6 6-6" /> },
  chevronRight: { stroke: 2.4, body: <Path d="m9 18 6-6-6-6" /> },
  share: {
    stroke: 2.2,
    body: <Path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  },
  /** An × a little heavier than `close`. */
  dismiss: { stroke: 2.2, body: <Path d="M6 6l12 12M18 6L6 18" /> },
  question: {
    stroke: 2.2,
    body: (
      <>
        <Path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.9" />
        <Circle cx={12} cy={17.4} r={0.6} fill="currentColor" />
      </>
    ),
  },
  check: { stroke: 2.4, body: <Path d="M20 6 9 17l-5-5" /> },
  minus: { stroke: 2.4, body: <Path d="M5 12h14" /> },
  plus: {
    stroke: 2.4,
    body: (
      <>
        <Path d="M12 5v14" />
        <Path d="M5 12h14" />
      </>
    ),
  },
  mapPin: {
    stroke: 2,
    body: (
      <>
        <Path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <Circle cx={12} cy={10} r={3} />
      </>
    ),
  },
  table: {
    stroke: 2,
    body: (
      <>
        <Ellipse cx={12} cy={7} rx={9.5} ry={3.5} />
        <Path d="M12 10.5V20" />
        <Path d="M7.5 20.5h9" />
      </>
    ),
  },
  receipt: {
    stroke: 1.8,
    body: (
      <>
        <Path d="M5 3v18l2.5-1.5L10 21l2-1.5 2 1.5 2.5-1.5L19 21V3l-2.5 1.5L14 3l-2 1.5L10 3 7.5 4.5z" />
        <Path d="M9 9h6M9 13h6" />
      </>
    ),
  },
  /** Solid, with a straw. */
  cup: {
    stroke: 18,
    body: (
      <G transform="translate(11.58 13.4) scale(0.14)">
        <Path d="M-46 -40H46L34 62H-34Z" fill="currentColor" />
        <Path d="M8 -40 24 -82H52" />
      </G>
    ),
  },
} satisfies Record<string, { stroke: number; body: ReactNode }>;

export type IconName = keyof typeof icons;

interface IconProps {
  name: IconName;
  size: number;
  color: string;
}

/** Decorative: the button around it carries the label. */
export function Icon({ name, size, color }: IconProps) {
  const icon = icons[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      stroke={color}
      strokeWidth={icon.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      pointerEvents="none"
    >
      {icon.body}
    </Svg>
  );
}
