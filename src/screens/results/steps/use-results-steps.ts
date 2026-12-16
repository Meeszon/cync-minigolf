import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { haptics, useSharedValues } from '@/components/motion';

import type { useResultsFireworks } from '../fireworks/use-results-fireworks';
import type { LeaderboardCardHandle } from '../leaderboard/leaderboard-card';
import type { PodiumCardHandle } from '../podium/podium-card';
import type { RaceCardHandle } from '../race/race-card';
import { RESULTS } from '../results-layout';
import type { DiscSpots, FlyLayerHandle } from './carry';
import type { Step } from './step-track';
import { useStepFade } from './use-step-fade';

interface ResultsStepsOptions {
  podiumRef: RefObject<PodiumCardHandle | null>;
  raceRef: RefObject<RaceCardHandle | null>;
  boardRef: RefObject<LeaderboardCardHandle | null>;
  flyRef: RefObject<FlyLayerHandle | null>;
  fireworks: ReturnType<typeof useResultsFireworks>;
  /** You are in the leaderboard's top three: it gets fireworks too. */
  inTopThree: boolean;
  reduceMotion: boolean;
}

/** The podium, the race and the leaderboard: the balls fly from one step's card to the next's. */
export function useResultsSteps({
  podiumRef,
  raceRef,
  boardRef,
  flyRef,
  fireworks,
  inTopThree,
  reduceMotion,
}: ResultsStepsOptions) {
  const [step, setStep] = useState<Step>(0);
  const carried = useSharedValues([false, false, false]);
  const { shown, shift, crossFade } = useStepFade(reduceMotion);
  const { launch, launchAfterReveal, stop: stopFireworks } = fireworks;
  // The race plays the first time it is reached; later visits show it at rest.
  const raced = useRef(false);

  const busy = useRef(false);
  const at = useRef<Step>(0);
  const queued = useRef<Step | null>(null);
  const left = useRef(false);
  // Moved on to Share or Home: this screen stays mounted under it.
  const quiet = useRef(false);
  const landing = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      busy.current = false;
      queued.current = null;
      clearTimeout(landing.current ?? undefined);
    };
  }, []);

  const revealPodium = useCallback(
    () => launchAfterReveal(podiumRef.current?.reveal() ?? 0),
    [launchAfterReveal, podiumRef],
  );

  // The reveal starts as the screen arrives, so the podium never shows at rest first.
  const arrived = useRef(false);
  useLayoutEffect(() => {
    if (arrived.current) return;
    arrived.current = true;
    revealPodium();
  }, [revealPodium]);

  const discsOf = async (s: Step): Promise<DiscSpots> =>
    (await [podiumRef, raceRef, boardRef][s].current?.discs()) ?? {};

  const carryBalls = (from: Step, to: Step, spots: [DiscSpots, DiscSpots], ms: number) => {
    const leaving = carried[from];
    const arriving = carried[to];
    leaving.set(true);
    arriving.set(true);
    flyRef.current?.fly(...spots, ms, () => {
      'worklet';
      leaving.set(false);
      arriving.set(false);
    });
  };

  const go = async (next: Step) => {
    if (busy.current) {
      queued.current = next;
      return;
    }
    const from = at.current;
    if (next === from) return;
    busy.current = true;
    quiet.current = false;
    const forward = next > from;
    const racing = next === 1 && forward && !raced.current;
    if (next === 1) raceRef.current?.prepare(racing);
    if (from === 1) raceRef.current?.stop();
    if (from === 0) {
      stopFireworks();
      podiumRef.current?.quiet();
    }
    const spots = reduceMotion ? null : await Promise.all([discsOf(from), discsOf(next)]);
    if (left.current) return;

    const ms = forward ? RESULTS.carry.forward : RESULTS.carry.back;
    const landAt = reduceMotion ? 0 : ms;
    at.current = next;
    setStep(next);
    crossFade(from, next, forward ? 1 : -1);
    if (spots) carryBalls(from, next, spots, ms);
    if (next === 0) podiumRef.current?.show();
    if (racing) {
      raced.current = true;
      raceRef.current?.replayAfter(landAt + RESULTS.raceAfterLanding);
    }
    if (next === 2) {
      boardRef.current?.enter(landAt);
      if (inTopThree) void launch(landAt, true);
    }
    landing.current = setTimeout(() => {
      busy.current = false;
      if (!quiet.current) haptics.tick();
      const then = queued.current;
      queued.current = null;
      if (then !== null && !quiet.current) void go(then);
    }, landAt);
  };

  const turn = (by: 1 | -1) => {
    const next = (queued.current ?? at.current) + by;
    if (next >= 0 && next <= 2) void go(next as Step);
  };

  const replay = () => {
    if (step === 0) revealPodium();
    else if (step === 1) raceRef.current?.replay();
    else boardRef.current?.replay();
  };

  const pick = (s: Step) => (s === step ? replay() : void go(s));

  const hush = () => {
    quiet.current = true;
    podiumRef.current?.quiet();
  };

  return { step, hush, turn, pick, revealPodium, carried, shown, shift };
}
