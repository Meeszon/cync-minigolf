/* eslint-disable no-restricted-syntax, react/no-unescaped-entities */
// PROTOTYPE (throwaway, branch prototype/next-round-day-pass): where "Play another round" sits on a day pass.
// A: Results' last button is "Play another round", "Done for today" under it.
// B: Results unchanged; Return balls gets "Play another round" while the balls are out.
// C: Results' Home opens a sheet: "Play another round" / "Done for today".
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { create } from 'zustand';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { Sheet, SheetLine, SheetTitle } from '@/components/sheet/sheet';
import type { GameState, Round } from '@/domain';

export type NextRoundVariant = 'A' | 'B' | 'C';
const VARIANTS: NextRoundVariant[] = ['A', 'B', 'C'];
const NAMES: Record<NextRoundVariant, string> = {
  A: 'Choice on Results',
  B: 'Choice on Return balls',
  C: 'Sheet after Home',
};

function initialVariant(): NextRoundVariant {
  if (Platform.OS !== 'web') return 'A';
  const v = new URLSearchParams(window.location.search).get('variant');
  return v === 'B' || v === 'C' ? v : 'A';
}

interface PrototypeState {
  variant: NextRoundVariant;
  roundNumber: number;
  previewOpen: boolean;
  log: string[];
  setVariant: (v: NextRoundVariant) => void;
  playAnother: (from: string) => void;
  doneForToday: (from: string) => void;
  closePreview: () => void;
}

export const useNextRoundPrototype = create<PrototypeState>((set) => ({
  variant: initialVariant(),
  roundNumber: 1,
  previewOpen: false,
  log: [],
  setVariant: (variant) => {
    if (Platform.OS === 'web') {
      const url = new URL(window.location.href);
      url.searchParams.set('variant', variant);
      window.history.replaceState(null, '', url);
    }
    set({ variant, previewOpen: false });
  },
  playAnother: (from) =>
    set((s) => ({
      previewOpen: true,
      roundNumber: s.roundNumber + 1,
      log: [...s.log, `Play another round (from ${from})`],
    })),
  doneForToday: (from) => set((s) => ({ log: [...s.log, `Done for today (from ${from})`] })),
  closePreview: () => set({ previewOpen: false }),
}));

export function NextRoundSwitcher() {
  const { variant, setVariant, log, roundNumber } = useNextRoundPrototype();
  const cycle = (d: number) =>
    setVariant(VARIANTS[(VARIANTS.indexOf(variant) + d + VARIANTS.length) % VARIANTS.length]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') cycle(-1);
      if (e.key === 'ArrowRight') cycle(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!__DEV__) return null;
  return (
    <View pointerEvents="box-none" style={styles.switcherWrap}>
      <View style={styles.switcher}>
        <Pressable onPress={() => cycle(-1)} hitSlop={12}>
          <Text style={styles.switcherText}>‹</Text>
        </Pressable>
        <View style={styles.switcherMiddle}>
          <Text style={styles.switcherText}>
            {variant} ({NAMES[variant]})
          </Text>
          <Text style={styles.switcherState}>
            round {roundNumber} · {log.length ? log[log.length - 1] : 'no choice yet'}
          </Text>
        </View>
        <Pressable onPress={() => cycle(1)} hitSlop={12}>
          <Text style={styles.switcherText}>›</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function AnotherRoundSheet({
  open,
  onPlay,
  onDone,
  onStay,
}: {
  open: boolean;
  onPlay: () => void;
  onDone: () => void;
  onStay: () => void;
}) {
  return (
    <Sheet open={open} onClose={onStay} accessibilityLabel="Another round?">
      <SheetTitle>Another round?</SheetTitle>
      <SheetLine>Your day pass covers as many rounds as you like today.</SheetLine>
      <SheetLine>Same balls, same players.</SheetLine>
      <PrimaryButton label="Play another round" onPress={onPlay} style={{ marginTop: 24 }} />
      <TextButton label="Done for today" onPress={onDone} height={44} style={{ marginTop: 10 }} />
    </Sheet>
  );
}

export function NextRoundPreview({ game, round }: { game: GameState; round: Round }) {
  const { previewOpen, closePreview, roundNumber } = useNextRoundPrototype();
  if (!previewOpen) return null;
  const color = (ball: string) => round.balls.find((b) => b.id === ball)?.colorName ?? ball;
  return (
    <View style={styles.preview}>
      <Text style={styles.previewCaps}>PROTOTYPE · stands in for the next round's start</Text>
      <Text style={styles.previewTitle}>Round {roundNumber}</Text>
      <Text style={styles.previewLine}>
        Would glide to the round, Round not started, the same group:
      </Text>
      {game.players.map((p) => (
        <Text key={p.ball} style={styles.previewLine}>
          · {p.name || color(p.ball)} ({color(p.ball)})
        </Text>
      ))}
      <Text style={styles.previewLine}>
        Open questions here: pick the course again (PAR)? what do the group's other phones see? tab
        and unused coupons carried over?
      </Text>
      <PrimaryButton label="Back (prototype)" onPress={closePreview} style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  switcherWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 6,
    alignItems: 'center',
    zIndex: 1000,
  },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ffe600',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  switcherMiddle: { alignItems: 'center' },
  switcherText: { color: '#000', fontSize: 15, fontWeight: '700' },
  switcherState: { color: '#000', fontSize: 11 },
  preview: {
    ...StyleSheet.absoluteFill,
    zIndex: 900,
    backgroundColor: '#0c2a1e',
    padding: 24,
    paddingTop: 80,
    gap: 8,
  },
  previewCaps: { color: '#ffe600', fontSize: 12, fontWeight: '700' },
  previewTitle: { color: '#fff', fontSize: 30, fontWeight: '700' },
  previewLine: { color: 'rgba(255,255,255,0.85)', fontSize: 16, lineHeight: 22 },
});
