import { Image, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { usePickedFade } from '@/components/sheet/choice-row';
import { Sheet } from '@/components/sheet/sheet';
import { QuietButton, SheetBox, SheetStack } from '@/components/sheet/sheet-parts';
import { sheetPartsLayout } from '@/components/sheet/sheet-layout';
import { ThemedText } from '@/components/themed-text';
import { cssGradient } from '@/components/ground';
import { useTheme } from '@/theme/theme-provider';

import { protoCopy, type CourseRow, type VariantProps } from './courses';

const ROW = { height: 76, thumb: { width: 64, height: 52, radius: 14 }, art: 1.25 };
const TICK = sheetPartsLayout.choice;

/** A modal list: the app's sheet, one row per course. */
export function SheetVariant({ open, courses, current, onPick, onClose }: VariantProps) {
  const copy = useCopy();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={protoCopy.picker}>
      <SheetStack title={protoCopy.picker}>
        <SheetBox rows>
          {courses.map((course) => (
            <Row
              key={course.id}
              course={course}
              selected={course.id === current}
              onPress={() => onPick(course.id)}
            />
          ))}
        </SheetBox>
        <QuietButton label={copy.common.cancel} onPress={onClose} />
      </SheetStack>
    </Sheet>
  );
}

function Row({
  course,
  selected,
  onPress,
}: {
  course: CourseRow;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const tick = usePickedFade(selected);
  const { thumb } = ROW;
  return (
    <PressableScale
      press="none"
      pressedFill="rgba(255,255,255,0.06)"
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${course.name}, ${course.line}`}
      style={[styles.row, { height: ROW.height }]}
    >
      {/* The course's own ground behind its island: the colour it plays in. */}
      <View
        style={[
          styles.thumb,
          {
            width: thumb.width,
            height: thumb.height,
            borderRadius: thumb.radius,
            backgroundImage: cssGradient(course.course.gradients.ground),
          },
        ]}
      >
        <Image
          source={course.island}
          resizeMode="contain"
          style={{ width: thumb.width * ROW.art, height: thumb.height * ROW.art }}
        />
      </View>
      <View style={styles.text}>
        <ThemedText variant="orderLineName" numberOfLines={1}>
          {course.name}
        </ThemedText>
        <ThemedText variant="couponLine" color={theme.colors.textSecondary} numberOfLines={1}>
          {course.line}
        </ThemedText>
      </View>
      <View style={[styles.ring, { width: TICK.tick, height: TICK.tick }]}>
        <Animated.View
          style={[
            styles.ticked,
            { width: TICK.tick, height: TICK.tick, backgroundColor: theme.colors.primaryFill },
            tick,
          ]}
        >
          <Icon name="check" size={TICK.tickIcon} color={theme.colors.ink} />
        </Animated.View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: 8,
    paddingRight: TICK.padRight,
    borderRadius: 18,
  },
  thumb: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  ring: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  ticked: {
    position: 'absolute',
    top: -2,
    left: -2,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
