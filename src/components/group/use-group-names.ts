import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { haptics } from '@/components/motion';
import type { BallId } from '@/domain';
import type { SendResult } from '@/round';

import {
  commitName,
  fieldValue,
  isNameField,
  nextEmptySeat,
  ONBOARDING_NAMING,
  type GroupRow,
  type NamingRules,
} from './group-rows';

type Input = ComponentRef<typeof TextInput>;

interface UseGroupNamesOptions {
  rows: readonly GroupRow[];
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  toast: { show: (message: string) => void; hide: () => void };
  rules?: NamingRules;
  unreachable: string;
  tooShort: string;
}

export function useGroupNames({
  rows,
  nameBall,
  toast,
  rules = ONBOARDING_NAMING,
  unreachable,
  tooShort,
}: UseGroupNamesOptions) {
  const [typed, setTyped] = useState<Record<BallId, string>>({});
  const current = useRef({ rows, typed, rules });
  const inputs = useRef(new Map<BallId, Input>());
  const focusedRow = useSharedValue(-1);

  useEffect(() => {
    current.current.rows = rows;
    current.current.rules = rules;
  }, [rows, rules]);

  const setDraft = useCallback((ball: BallId, text: string | undefined) => {
    const next = { ...current.current.typed };
    if (text === undefined) delete next[ball];
    else next[ball] = text;
    current.current.typed = next;
    setTyped(next);
  }, []);

  useEffect(() => {
    const open = new Set(rows.filter((r) => isNameField(r, rules)).map((r) => r.ball));
    const gone = Object.keys(current.current.typed).filter((ball) => !open.has(ball));
    gone.forEach((ball) => setDraft(ball, undefined));
  }, [rows, rules, setDraft]);

  // The draft goes first, so the blur as Join the round flushes it commits nothing.
  const commit = useCallback(
    async (ball: BallId): Promise<boolean> => {
      const text = current.current.typed[ball];
      if (text === undefined) return true;
      const decision = commitName(text, ball, current.current.rows, current.current.rules);
      if (decision.type === 'refuse') return false;
      setDraft(ball, undefined);
      if (decision.type === 'keep') return true;
      const result = await nameBall(ball, decision.name);
      if (!result.ok) toast.show(unreachable);
      return result.ok;
    },
    [nameBall, setDraft, toast, unreachable],
  );

  const type = useCallback((ball: BallId, text: string) => setDraft(ball, text), [setDraft]);

  // No React state here: the keyboard is coming up.
  const focus = useCallback(
    (ball: BallId) => focusedRow.set(current.current.rows.findIndex((r) => r.ball === ball)),
    [focusedRow],
  );

  const blur = useCallback((ball: BallId) => void commit(ball), [commit]);

  const submit = useCallback((ball: BallId) => {
    const { rows: now, typed: drafts, rules: naming } = current.current;
    const next = nextEmptySeat(now, ball, drafts, naming);
    // Focusing the next field blurs this one, which sends its name.
    if (next) inputs.current.get(next)?.focus();
    else inputs.current.get(ball)?.blur();
  }, []);

  const flush = useCallback(async () => {
    const balls = Object.keys(current.current.typed);
    const { rows: now, typed: drafts, rules: naming } = current.current;
    const refused = anyRefused(drafts, now, naming);
    const results = await Promise.all(balls.map((ball) => commit(ball)));
    if (refused) {
      haptics.error();
      toast.show(tooShort);
    }
    return results.every(Boolean);
  }, [commit, toast, tooShort]);

  const inputRef = useCallback(
    (ball: BallId) => (input: Input | null) => {
      if (input) inputs.current.set(ball, input);
      else inputs.current.delete(ball);
    },
    [],
  );

  const valueOf = useCallback((row: GroupRow) => typed[row.ball] ?? fieldValue(row), [typed]);

  return {
    typed,
    refused: anyRefused(typed, rows, rules),
    focusedRow,
    valueOf,
    type,
    focus,
    blur,
    submit,
    flush,
    inputRef,
    returnKey: (ball: BallId): 'next' | 'done' =>
      nextEmptySeat(rows, ball, typed, rules) ? 'next' : 'done',
  };
}

function anyRefused(
  typed: Readonly<Record<BallId, string>>,
  rows: readonly GroupRow[],
  rules: NamingRules,
): boolean {
  return Object.entries(typed).some(
    ([ball, text]) => commitName(text, ball, rows, rules).type === 'refuse',
  );
}
