import { useCallback, useReducer, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useTimeline } from '@/components/motion';
import type { JoinStatus } from '@/round';

import { joinCodeFromQr } from './join-code';
import { completedCode, initialJoinFlow, joinFlow, type JoinFlowState } from './join-flow';

/** Timing from the walkthrough (Scr_scan), in ms. */
export const JOIN_TIMING = {
  /** A typed code: the pause between the last digit and the verdict. */
  verdict: 260,
  /** A wrong code: the boxes empty this long after the shake starts. */
  clear: 560,
  /** A right code: the next screen comes this long after the boxes start turning white. */
  next: 1000,
  /** A scanned QR: the corners close on it, then its digits type in this far apart... */
  scanLock: 300,
  scanDigit: 110,
  /** ...and the verdict comes this long after the last digit. */
  scanVerdict: 450,
  /** A QR that was wrong is not tried again for this long (it is probably still in view). */
  scanRetry: 3000,
} as const;

interface UseJoinFlowOptions {
  /** Joins the round with this code (the round store). */
  join: (code: string) => Promise<JoinStatus>;
  /** The code was right and the accepted sequence has played. */
  onJoined: () => void;
  reduceMotion: boolean;
}

export function useJoinFlow({ join, onJoined, reduceMotion }: UseJoinFlowOptions) {
  const [state, dispatch] = useReducer(joinFlow, initialJoinFlow);
  const { later } = useTimeline(reduceMotion);
  // The reducer's state, readable in callbacks without making them change on every digit. Only
  // `send` changes it, with the same pure reducer, so it never falls behind `state`.
  const current = useRef<JoinFlowState>(initialJoinFlow);
  const rejected = useRef<{ data: string; at: number } | null>(null);

  const send = useCallback((action: Parameters<typeof joinFlow>[1]) => {
    const before = current.current;
    const after = joinFlow(before, action);
    current.current = after;
    dispatch(action);
    return { before, after };
  }, []);

  /** Checks the code; the verdict shows no sooner than `minDelay` after it started. */
  const check = useCallback(
    async (code: string, minDelay: number, onWrong?: () => void) => {
      const started = Date.now();
      const status = await join(code);
      const wait = Math.max(0, minDelay - (Date.now() - started));
      later(wait, () => {
        const result =
          status === 'joined' ? 'joined' : status === 'unreachable' ? 'unreachable' : 'wrongCode';
        send({ type: 'verdict', result });
        if (result === 'joined') {
          AccessibilityInfo.announceForAccessibility('Code accepted. Joining the round.');
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          later(JOIN_TIMING.next, onJoined);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        onWrong?.();
        later(JOIN_TIMING.clear, () => send({ type: 'reset' }));
      });
    },
    [join, later, onJoined, send],
  );

  const digit = useCallback(
    (d: string) => {
      const { before, after } = send({ type: 'digit', digit: d });
      const code = completedCode(before, after);
      if (code) void check(code, JOIN_TIMING.verdict);
    },
    [check, send],
  );

  const scanned = useCallback(
    (data: string) => {
      const last = rejected.current;
      if (last && last.data === data && Date.now() - last.at < JOIN_TIMING.scanRetry) return;
      const { before, after } = send({ type: 'scanned' });
      if (after === before) return;

      // Wrong QR: A QR without a round's code is checked like a typed one: it shakes.
      const code = joinCodeFromQr(data) ?? '';
      const typed = code.length;
      for (let i = 1; i <= typed; i++) {
        later(JOIN_TIMING.scanLock + (i - 1) * JOIN_TIMING.scanDigit, () =>
          send({ type: 'scanTyped', value: code.slice(0, i) }),
        );
      }
      const verdictAt =
        JOIN_TIMING.scanLock +
        Math.max(0, typed - 1) * JOIN_TIMING.scanDigit +
        JOIN_TIMING.scanVerdict;
      void check(code, verdictAt, () => {
        rejected.current = { data, at: Date.now() };
      });
    },
    [check, later, send],
  );

  return {
    state,
    cameraOn: useCallback(() => send({ type: 'cameraOn' }), [send]),
    openCode: useCallback(() => send({ type: 'openCode' }), [send]),
    closeCode: useCallback(() => send({ type: 'closeCode' }), [send]),
    deleteDigit: useCallback(() => send({ type: 'delete' }), [send]),
    digit,
    scanned,
  };
}
