import { Canvas, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

const CROWN_PATH = 'M4 9l7.5 6.5L18 3l6.5 12.5L32 9l-3 16H7z';
const BOX = { width: 36, height: 28 };
export const CROWN_GOLD = '#F2B33D';
const SHINE = { from: -14, travel: 64, width: 12 };

interface CrownProps {
  width: number;
  edge?: number;
  shine?: SharedValue<number>;
}

export function Crown({ width, edge = 2, shine }: CrownProps) {
  const scale = width / BOX.width;
  const height = Math.round(BOX.height * scale);
  const path = useMemo(() => Skia.Path.MakeFromSVGString(CROWN_PATH)!, []);
  const transform = useMemo(() => [{ scale }], [scale]);
  const shineX = useDerivedValue(() => SHINE.from + SHINE.travel * (shine ? shine.get() : 0));
  const start = useDerivedValue(() => vec(shineX.get(), 0));
  const end = useDerivedValue(() => vec(shineX.get() + SHINE.width, 0));
  return (
    <Canvas style={{ width, height }} pointerEvents="none">
      <Group transform={transform}>
        <Path path={path} color={CROWN_GOLD} />
        <Path
          path={path}
          color="#FFFFFF"
          style="stroke"
          strokeWidth={edge}
          strokeJoin="round"
        />
        {shine ? (
          <Group clip={path}>
            <Rect x={shineX} y={-4} width={SHINE.width} height={36}>
              <LinearGradient
                start={start}
                end={end}
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.8)', 'rgba(255,255,255,0)']}
              />
            </Rect>
          </Group>
        ) : null}
      </Group>
    </Canvas>
  );
}
