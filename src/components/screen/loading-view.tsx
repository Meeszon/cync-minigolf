import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { Screen } from './screen';

/** As big as the web splash's mark, so the page's splash hands over to this without a jump. */
const MARK_SIZE = 64;

interface LoadingViewProps {
  /** The venue's mark in the middle, as the web page's static splash shows it. */
  mark?: boolean;
}

/** The ground while something loads; nothing moves or speaks. */
export function LoadingView({ mark = false }: LoadingViewProps) {
  return <Screen>{mark ? <VenueMark /> : null}</Screen>;
}

function VenueMark() {
  const theme = useTheme();
  const { box, paths } = theme.venue.brand.ball.seatMark;
  const scale = MARK_SIZE / Math.max(box.width, box.height);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.centre}
    >
      <Svg
        width={box.width * scale}
        height={box.height * scale}
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      >
        {paths.map((p, i) => (
          <Path
            key={i}
            d={p.d}
            fill={theme.colors.text}
            fillRule={p.evenOdd ? 'evenodd' : 'nonzero'}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
