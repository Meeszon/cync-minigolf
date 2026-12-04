import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import { useVenueStore } from '@/venue/venue-store';
import { venueIds, venues } from '@/venue/venues';

import { ThemedText } from './themed-text';

/**
 * A temporary switch between the venues, to compare their themes on a phone. It moves into the
 * dev panel in plan step 3.
 */
export function VenueSwitch() {
  const theme = useTheme();
  const selectedId = useVenueStore((state) => state.venueId);
  const setVenueId = useVenueStore((state) => state.setVenueId);

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Venue"
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.buttonFill,
          borderColor: theme.colors.buttonEdge,
          borderRadius: theme.radii.pill,
          padding: theme.spacing.xxs,
        },
      ]}
    >
      {venueIds.map((id) => {
        const selected = id === selectedId;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              setVenueId(id);
            }}
            style={({ pressed }) => [
              styles.option,
              {
                borderRadius: theme.radii.pill,
                backgroundColor: selected ? theme.colors.primaryFill : 'transparent',
                opacity: pressed && !selected ? 0.7 : 1,
              },
            ]}
          >
            <ThemedText variant="caps" color={selected ? theme.colors.ink : theme.colors.text}>
              {venues[id].name}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
