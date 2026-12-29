import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function FitLine({
  align = 'left',
  children,
}: {
  align?: 'left' | 'center';
  children: ReactNode;
}) {
  const [room, setRoom] = useState(0);
  const [width, setWidth] = useState(0);
  const scale = room > 0 && width > room ? room / width : 1;
  const side = align === 'center' ? 'center' : 'flex-start';
  return (
    <View
      onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
      style={[styles.room, { alignItems: side }]}
    >
      <View style={[styles.unbounded, { alignItems: side }]}>
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={[styles.row, { transform: [{ scale }], transformOrigin: `${align} center` }]}
        >
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: {
    alignSelf: 'stretch',
  },
  unbounded: {
    width: 1000,
  },
  row: {
    flexDirection: 'row',
  },
});

// A display font's stacked accents stand higher than its line, and iOS cuts text off at its box.
export const accentRoom = { paddingTop: 8, marginTop: -8 } as const;
