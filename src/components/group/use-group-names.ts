import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { NAME_MAX_LENGTH, type BallId } from '@/domain';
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
  /** What the toast says when a name doesn't reach the round. */
  unreachable: string;
}

/** Names typed on Your group stay on this phone until the field is left, then go to every phone. */
export function useGroupNames({
  rows,
  nameBall,
  toast,
  rules = ONBOARDING_NAMING,
  unreachable,
}: UseGroupNamesOptions) {
  // By ball; a field not in here shows its name.
  const [typed, setTyped] = useState<Record<BallId, string>>({});
  const current = useRef({ rows, typed, rules });
  const inputs = useRef(new Map<BallId, Input>());
  // The row being typed in, by index, for the keyboard lift; -1 for none.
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

  // A seat a friend claims mid-typing drops what was typed there.
  useEffect(() => {
    const open = new Set(rows.filter((r) => isNameField(r, rules)).map((r) => r.ball));
    const gone = Object.keys(current.current.typed).filter((ball) => !open.has(ball));
    gone.forEach((ball) => setDraft(ball, undefined));
  }, [rows, rules, setDraft]);

  // The draft is taken out first, so a second commit (the field blurring as Join the round
  // flushes it) does nothing.
  const commit = useCallback(
    async (ball: BallId): Promise<boolean> => {
      const text = current.current.typed[ball];
      if (text === undefined) return true;
      const decision = commitName(text, ball, current.current.rows, current.current.rules);
      setDraft(ball, undefined);
      if (decision.type === 'keep') return true;
      const result = await nameBall(ball, decision.name);
      if (!result.ok) toast.show(unreachable);
      return result.ok;
    },
    [nameBall, setDraft, toast, unreachable],
  );

  const type = useCallback(
    (ball: BallId, text: string) => setDraft(ball, text.slice(0, NAME_MAX_LENGTH)),
    [setDraft],
  );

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
    const results = await Promise.all(balls.map((ball) => commit(ball)));
    return results.every(Boolean);
  }, [commit]);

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
