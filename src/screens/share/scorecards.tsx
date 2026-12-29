import { useEffect, type Ref } from 'react';
import { Image, StyleSheet, View, type HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { cssGradient } from '@/theme/css-gradient';
import { FitLine, accentRoom } from '@/components/fit-line';
import { Icon } from '@/components/icon';
import { useTheme } from '@/theme/theme-provider';

import { PaperGrid } from './paper-grid';
import { PaperText } from './paper-text';
import { Paper, PaperBody, PaperHead, TotalsList, usePaperText } from './scorecard-paper';
import { ShareGlyph } from './share-icons';
import { SHARE } from './share-layout';
import type { ShareView } from './share-view';

const P = SHARE.paper;

interface CardProps {
  view: ShareView;
  paperRef?: Ref<HostInstance>;
}

export function TotalsCard({ view, paperRef }: CardProps) {
  const text = usePaperText();
  return (
    <Paper paperRef={paperRef}>
      <PaperBody>
        <PaperHead view={view} />
        <View style={{ marginTop: P.headlineTop }}>
          <FitLine>
            <PaperText style={[text.headline[view.headlineSize], accentRoom]}>
              {view.headline}
            </PaperText>
          </FitLine>
        </View>
        <PaperText style={[text.meta, { marginTop: P.subTop }]}>{view.totalsLine}</PaperText>
        <TotalsList rows={view.rows} />
      </PaperBody>
    </Paper>
  );
}

export function HolesCard({ view, paperRef }: CardProps) {
  const copy = useCopy();
  const text = usePaperText();
  return (
    <Paper paperRef={paperRef}>
      <PaperBody>
        <PaperHead view={view} />
        <PaperText style={[text.headline.medium, { marginTop: P.listTop }]}>
          {copy.share.everyHole}
        </PaperText>
        {view.tables.map((table, i) => (
          <View key={table.from} style={i > 0 ? { marginTop: P.grid.gap - P.listTop } : null}>
            <PaperGrid view={view} table={table} />
          </View>
        ))}
      </PaperBody>
    </Paper>
  );
}

export function PhotoCard({
  view,
  paperRef,
  photo,
  reduceMotion,
}: CardProps & { photo: string | null; reduceMotion: boolean }) {
  const copy = useCopy();
  const theme = useTheme();
  const text = usePaperText();
  const has = useSharedValue(photo ? 1 : 0);
  useEffect(() => {
    has.set(withTiming(photo ? 1 : 0, { duration: reduceMotion ? 0 : SHARE.photoFade }));
  }, [has, photo, reduceMotion]);
  const emptyStyle = useAnimatedStyle(() => ({ opacity: 1 - has.get() }));
  const fullStyle = useAnimatedStyle(() => ({ opacity: has.get() }));
  const headline = view.headlineSize === 'large' ? 'medium' : view.headlineSize;
  const ph = P.photo;

  return (
    <Paper
      paperRef={paperRef}
      overlay={
        photo ? (
          <View style={[styles.change, { top: ph.changeTop, right: ph.changeInset }]}>
            <ShareGlyph name="swap" size={16} color={theme.colors.text} />
          </View>
        ) : null
      }
    >
      <View style={{ height: ph.height }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.empty,
            { backgroundImage: cssGradient(theme.gradients.ground) },
            emptyStyle,
          ]}
        >
          <View style={[styles.add, { boxShadow: theme.buttonShadow }]}>
            <Icon name="camera" size={24} color={theme.colors.ink} />
          </View>
          <PaperText style={[theme.text.button, styles.addLabel, { color: theme.colors.text }]}>
            {copy.share.addPhoto}
          </PaperText>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, fullStyle]}>
          {photo ? <Image source={{ uri: photo }} style={styles.photo} /> : null}
        </Animated.View>
      </View>
      <View style={styles.photoBody}>
        <FitLine>
          <PaperText style={[text.headline[headline], accentRoom]}>{view.headline}</PaperText>
        </FitLine>
        <PaperText style={[text.meta, { marginTop: P.subTop }]}>{view.photoLine}</PaperText>
        <TotalsList rows={view.rows} rowHeight={P.photoRow} fontSize={14} top={8} />
      </View>
    </Paper>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  add: {
    width: P.photo.add,
    height: P.photo.add,
    borderRadius: P.photo.add / 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabel: {
    fontSize: 16,
    lineHeight: 20,
  },
  photo: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoBody: {
    paddingTop: 14,
    paddingHorizontal: P.padX,
    paddingBottom: P.padBottom,
  },
  change: {
    position: 'absolute',
    width: P.photo.change,
    height: P.photo.change,
    borderRadius: P.photo.change / 2,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
