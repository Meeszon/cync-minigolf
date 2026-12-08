import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Keeps a row of texts on one line: it shrinks as a whole when it is wider than its place. */
export function FitLine({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState(0);
  const [width, setWidth] = useState(0);
  const scale = room > 0 && width > room ? room / width : 1;
  return (
    <View onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      <View style={styles.unbounded}>
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={[styles.row, { transform: [{ scale }] }]}
        >
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  unbounded: {
    width: 1000,
  },
  row: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    transformOrigin: 'left center',
  },
});
