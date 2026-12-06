import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { BallId } from '@/domain';
import type { SendResult } from '@/round';

import { NAME_MAX_LENGTH } from '../pick-ball/pick-flow';
import {
  commitName,
  fieldValue,
  GROUP_MESSAGES,
  isNameField,
  nextEmptySeat,
  ONBOARDING_NAMING,
  type GroupRow,
  type NamingRules,
} from './group-flow';

type Input = ComponentRef<typeof TextInput>;

interface UseGroupNamesOptions {
  rows: readonly GroupRow[];
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  toast: { show: (message: string) => void; hide: () => void };
  /** Which rows take a name (default: the open seats, as before the round). */
  rules?: NamingRules;
}

/**
 * Naming the open seats on Your group (and, during the round, your own player: `rules`). What is typed stays on this phone until the field is left
 * (Return, another field, or the keyboard going away), then it is sent as the ball's name, so
 * every phone sees it. Two players may have the same name. Return jumps to the next empty open
 * seat, or puts the keyboard away after the last. A seat a friend claims on their own phone while
 * a name is being typed there drops what was typed.
 */
export function useGroupNames({
  rows,
  nameBall,
  toast,
  rules = ONBOARDING_NAMING,
}: UseGroupNamesOptions) {
  /** What is in the fields being typed in, by ball (a field not in here shows its name). */
  const [typed, setTyped] = useState<Record<BallId, string>>({});
  const current = useRef({ rows, typed, rules });
  const inputs = useRef(new Map<BallId, Input>());
  /** The row being typed in, by its place in the list (for the keyboard lift); -1 for none. */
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

  // A seat that is no longer a field (a friend claimed it on their phone) drops what was typed there.
  useEffect(() => {
    const open = new Set(rows.filter((r) => isNameField(r, rules)).map((r) => r.ball));
    const gone = Object.keys(current.current.typed).filter((ball) => !open.has(ball));
    gone.forEach((ball) => setDraft(ball, undefined));
  }, [rows, rules, setDraft]);

  /**
   * Sends what was typed in a field, once: the draft is taken out first, so a second commit (the
   * field blurring as Join the round flushes it) does nothing. False if it did not go through.
   */
  const commit = useCallback(
    async (ball: BallId): Promise<boolean> => {
      const text = current.current.typed[ball];
      if (text === undefined) return true;
      const decision = commitName(text, ball, current.current.rows, current.current.rules);
      setDraft(ball, undefined);
      if (decision.type === 'keep') return true;
      const result = await nameBall(ball, decision.name);
      if (!result.ok) toast.show(GROUP_MESSAGES.unreachable);
      return result.ok;
    },
    [nameBall, setDraft, toast],
  );

  const type = useCallback(
    (ball: BallId, text: string) => setDraft(ball, text.slice(0, NAME_MAX_LENGTH)),
    [setDraft],
  );

  // Focusing changes no React state (the keyboard is coming up): only the lift's row.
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

  /** Join the round: sends what is still being typed. False if a name did not go through. */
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
    /** Return's key: next while another empty open seat follows, done on the last. */
    returnKey: (ball: BallId): 'next' | 'done' =>
      nextEmptySeat(rows, ball, typed, rules) ? 'next' : 'done',
  };
}
