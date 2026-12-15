import { useCallback, useReducer, useRef } from 'react';

import { t } from '@/copy';
import { announce } from '@/components/announce';
import { haptics, useTimeline } from '@/components/motion';
import type { JoinStatus } from '@/round';

import { joinCodeFromQr } from './join-code';
import { completedCode, initialJoinState, joinReducer, type JoinState } from './join-view';

/** In ms. */
export const JOIN_TIMING = {
  /** Between a typed code's last digit and the verdict. */
  verdict: 260,
  /** After the shake starts. */
  clear: 560,
  /** After the boxes start turning white. */
  next: 1000,
  /** A scanned QR: the corners close on it, then its digits type in this far apart… */
  scanLock: 300,
  scanDigit: 110,
  /** …and the verdict comes this long after the last digit. */
  scanVerdict: 450,
  /** A wrong QR is probably still in view: don't retry it for this long. */
  scanRetry: 3000,
} as const;

interface UseJoinOptions {
  join: (code: string) => Promise<JoinStatus>;
  onJoined: () => void;
  reduceMotion: boolean;
}

export function useJoin({ join, onJoined, reduceMotion }: UseJoinOptions) {
  const [state, dispatch] = useReducer(joinReducer, initialJoinState);
  const { later } = useTimeline(reduceMotion);
  // The reducer's state, readable in callbacks without making them change on every digit. Only
  // `send` changes it, with the same pure reducer, so it never falls behind `state`.
  const current = useRef<JoinState>(initialJoinState);
  const rejected = useRef<{ data: string; at: number } | null>(null);

  const send = useCallback((action: Parameters<typeof joinReducer>[1]) => {
    const before = current.current;
    const after = joinReducer(before, action);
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
          announce(t().join.accepted);
          haptics.success();
          later(JOIN_TIMING.next, onJoined);
          return;
        }
        haptics.error();
        onWrong?.();
        // A typed code that could not reach the round stays for Try again.
        if (result === 'unreachable' && current.current.mode === 'code') return;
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

      // A QR without a round's code is checked like a typed one: it shakes.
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

  const retry = useCallback(() => {
    const { before, after } = send({ type: 'retry' });
    if (after !== before) void check(after.value, JOIN_TIMING.verdict);
  }, [check, send]);

  return {
    state,
    retry,
    cameraOn: useCallback(() => send({ type: 'cameraOn' }), [send]),
    cameraOff: useCallback(() => send({ type: 'cameraOff' }), [send]),
    openCode: useCallback(() => send({ type: 'openCode' }), [send]),
    closeCode: useCallback(() => send({ type: 'closeCode' }), [send]),
    deleteDigit: useCallback(() => send({ type: 'delete' }), [send]),
    digit,
    scanned,
  };
}
