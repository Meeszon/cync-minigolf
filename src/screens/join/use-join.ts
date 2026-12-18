import { useCallback, useReducer, useRef } from 'react';

import { t } from '@/copy';
import { announce } from '@/components/announce';
import { haptics, useTimeline } from '@/components/motion';
import type { JoinStatus } from '@/round';

import { joinCodeFromQr } from './join-code';
import { completedCode, initialJoinState, joinReducer, type JoinState } from './join-view';

export const JOIN_TIMING = {
  verdict: 260,
  clear: 560,
  next: 1000,
  scanLock: 300,
  scanDigit: 110,
  scanVerdict: 450,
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
  // Only `send` changes it, with the same reducer, so it never falls behind `state`.
  const current = useRef<JoinState>(initialJoinState);
  const rejected = useRef<{ data: string; at: number } | null>(null);

  const send = useCallback((action: Parameters<typeof joinReducer>[1]) => {
    const before = current.current;
    const after = joinReducer(before, action);
    current.current = after;
    dispatch(action);
    return { before, after };
  }, []);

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

  const typeIn = useCallback(
    (code: string, onWrong?: () => void) => {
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
      void check(code, verdictAt, onWrong);
    },
    [check, later, send],
  );

  const scanned = useCallback(
    (data: string) => {
      const last = rejected.current;
      if (last && last.data === data && Date.now() - last.at < JOIN_TIMING.scanRetry) return;
      const { before, after } = send({ type: 'scanned' });
      if (after === before) return;
      typeIn(joinCodeFromQr(data) ?? '', () => {
        rejected.current = { data, at: Date.now() };
      });
    },
    [send, typeIn],
  );

  const linked = useCallback(
    (code: string) => {
      const { before, after } = send({ type: 'linked' });
      if (after !== before) typeIn(code);
    },
    [send, typeIn],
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
    linked,
  };
}
