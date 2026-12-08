import type { ReactNode } from 'react';
import Svg, { Path } from 'react-native-svg';

// OPEN: Share icons. Kept here until they join the shared `Icon` set.
const glyphs = {
  download: { stroke: 2, body: <Path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" /> },
  swap: {
    stroke: 2.2,
    body: <Path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4" />,
  },
} satisfies Record<string, { stroke: number; body: ReactNode }>;

export function ShareGlyph({
  name,
  size,
  color,
}: {
  name: keyof typeof glyphs;
  size: number;
  color: string;
}) {
  const glyph = glyphs[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={glyph.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      pointerEvents="none"
    >
      {glyph.body}
    </Svg>
  );
}
