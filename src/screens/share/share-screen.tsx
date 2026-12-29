import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { EdgeBack, GlideView, haptics } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { Toast, useToast } from '@/components/toast';
import { useTheme } from '@/theme/theme-provider';

import { CardCarousel } from './card-carousel';
import { HolesCard, PhotoCard, TotalsCard } from './scorecards';
import { SaveButton } from './save-button';
import { captureCard, pickPhoto, saveCard, sendCard } from './share-actions';
import { SHARE } from './share-layout';
import type { CardIndex, ShareView } from './share-view';

const PHOTO_CARD: CardIndex = 2;
const GRID_CARD: CardIndex = 1;

export interface ShareScreenProps {
  view: ShareView;
  photo: string | null;
  onPhoto: (uri: string) => void;
  onClose: () => void;
}

export function ShareScreen({ view, photo, onPhoto, onClose }: ShareScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerBottom = useHeaderBottom();
  const reduceMotion = useReducedMotion();
  const toast = useToast();

  const [shown, setShown] = useState<CardIndex>(0);
  const [index, setIndex] = useState<CardIndex>(0);
  const [saved, setSaved] = useState(false);
  const totalsPaper = useRef<HostInstance>(null);
  const holesPaper = useRef<HostInstance>(null);
  const photoPaper = useRef<HostInstance>(null);
  const papers = [totalsPaper, holesPaper, photoPaper];
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const gone = useRef(false);
  useEffect(() => {
    const pending = timers.current;
    gone.current = false;
    return () => {
      gone.current = true;
      pending.forEach(clearTimeout);
    };
  }, []);
  const later = (fn: () => void, ms: number) => {
    if (!gone.current) timers.current.push(setTimeout(fn, ms));
  };

  const needPhoto = shown === PHOTO_CARD && !photo;

  const run = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } catch {
      toast.show(copy.share.failed);
    } finally {
      busy.current = false;
    }
  };

  const capture = async () => {
    const paper = papers[index].current;
    if (!paper) throw new Error('No card to capture');
    return captureCard(paper);
  };

  const addPhoto = () =>
    run(async () => {
      const result = await pickPhoto();
      if (result.kind === 'noCamera') toast.show(copy.share.noCameraAccess);
      if (result.kind !== 'photo') return;
      later(() => onPhoto(result.uri), reduceMotion ? 0 : SHARE.photoShowAfter);
    });

  const send = () =>
    run(async () => {
      const uri = await capture();
      // OPEN: Text with the share image.
      await sendCard(uri, index === GRID_CARD ? undefined : view.text);
    });

  const save = () =>
    run(async () => {
      if (needPhoto) return;
      const uri = await capture();
      if ((await saveCard(uri)) === 'denied') return toast.show(copy.share.noPhotosAccess);
      setSaved(true);
      later(haptics.tap, reduceMotion ? 0 : SHARE.saved.popIn);
      later(() => setSaved(false), SHARE.saved.hold);
    });

  const onCardTap = (card: CardIndex, y: number) => {
    if (card === PHOTO_CARD && y >= 0 && y < SHARE.paper.photo.height) void addPhoto();
  };

  const ctaBottom = insets.bottom + SHARE.ctaBottom;

  return (
    <Screen testID="share-screen">
      <ScreenHeader
        title={copy.share.title}
        left={<RoundIconButton icon="dismiss" label={copy.common.close} onPress={onClose} />}
        right={
          <SaveButton
            saved={saved}
            disabled={needPhoto}
            reduceMotion={reduceMotion}
            onPress={() => void save()}
          />
        }
      />
      <EdgeBack onBack={onClose} top={headerBottom}>
        <View
          style={[
            styles.stage,
            { top: headerBottom, bottom: ctaBottom + theme.layout.buttonHeight },
          ]}
        >
          <CardCarousel
            cards={[
              <TotalsCard key="totals" view={view} paperRef={totalsPaper} />,
              <HolesCard key="holes" view={view} paperRef={holesPaper} />,
              <PhotoCard
                key="photo"
                view={view}
                paperRef={photoPaper}
                photo={photo}
                reduceMotion={reduceMotion}
              />,
            ]}
            reduceMotion={reduceMotion}
            onShown={setShown}
            onIndex={setIndex}
            onCardTap={onCardTap}
          />
        </View>
        <Toast
          message={toast.message}
          bottom={ctaBottom + theme.layout.buttonHeight + theme.spacing.md}
        />
        <GlideView
          k={0.66}
          style={[
            styles.cta,
            { bottom: ctaBottom, left: theme.layout.screenInset, right: theme.layout.screenInset },
          ]}
        >
          <PrimaryButton
            label={needPhoto ? copy.share.addPhoto : copy.share.send}
            onPress={() => void (needPhoto ? addPhoto() : send())}
            testID="share-send"
          />
        </GlideView>
      </EdgeBack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  cta: {
    position: 'absolute',
  },
});
