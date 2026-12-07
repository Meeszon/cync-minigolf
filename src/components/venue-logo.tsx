import { BlendColor, Canvas, Group, ImageSVG, Paint, useSVG } from '@shopify/react-native-skia';

import { useTheme } from '@/theme/theme-provider';

interface VenueLogoProps {
  width: number;
  color?: string;
}

// OPEN: VenueLogo. No screen uses it yet.
export function VenueLogo({ width, color }: VenueLogoProps) {
  const { venue, colors } = useTheme();
  const { logo } = venue.brand;
  const svg = useSVG(logo.source);
  const height = (width * logo.height) / logo.width;
  // On native, ImageSVG ignores width/height, so draw it at its own size and scale the group.
  const scale = width / logo.width;

  return (
    <Canvas
      style={{ width, height }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${venue.name} logo`}
    >
      <Group
        transform={[{ scale }]}
        layer={
          <Paint>
            <BlendColor color={color ?? colors.text} mode="srcIn" />
          </Paint>
        }
      >
        <ImageSVG svg={svg} x={0} y={0} width={logo.width} height={logo.height} />
      </Group>
    </Canvas>
  );
}
