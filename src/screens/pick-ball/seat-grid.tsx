import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { SeatBall, type BallArt } from '@/components/ball';
import type { BallId } from '@/domain';

import { seatLabel, type Seat } from './pick-ball-view';
import type { SeatSpot } from './seat-layout';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

interface SeatGridProps {
  seats: readonly Seat[];
  spots: readonly SeatSpot[];
  art: BallArt | null;
  picked: BallId | null;
  /** The ball the 3D hero ball has taken over. */
  heroBall: BallId | null;
  picking: boolean;
  selecting: boolean;
  /** The grid's fade as Your name comes and goes. */
  style: AnimatedStyle;
  onTap: (ball: BallId) => void;
}

export function SeatGrid({
  seats,
  spots,
  art,
  picked,
  heroBall,
  picking,
  selecting,
  style,
  onTap,
}: SeatGridProps) {
  const copy = useCopy();
  return (
    <Animated.View
      accessibilityLabel={copy.pickBall.balls}
      pointerEvents={picking ? 'box-none' : 'none'}
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden={!picking}
      importantForAccessibility={picking ? 'auto' : 'no-hide-descendants'}
    >
      {seats.map((seat, i) => {
        const spot = spots[i];
        if (!spot) return null;
        const isPicked = seat.ball === picked;
        return (
          <Animated.View
            key={seat.ball}
            style={[
              styles.absolute,
              { left: spot.x - spot.colW / 2, top: spot.y - spot.size / 2 },
              style,
            ]}
          >
            <SeatBall
              art={art}
              color={seat.print}
              size={spot.size}
              width={spot.colW}
              labelGap={spot.labelGap}
              label={seat.label}
              taken={seat.taken}
              picked={isPicked && selecting}
              ringInstant={!selecting}
              ballHidden={seat.ball === heroBall && !picking}
              onPress={() => onTap(seat.ball)}
              accessibilityLabel={seatLabel(seat, isPicked)}
              testID={`seat-${seat.ball}`}
            />
          </Animated.View>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
