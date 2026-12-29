import { JOIN_CODE_LENGTH } from './join-code';

type JoinError = 'wrongCode' | 'unreachable';

export interface JoinState {
  mode: 'scan' | 'code';
  cameraOn: boolean;
  value: string;
  busy: boolean;
  locked: boolean;
  error: JoinError | null;
  shakeCount: number;
  accepted: boolean;
}

export type JoinAction =
  | { type: 'cameraOn' }
  | { type: 'cameraOff' }
  | { type: 'openCode' }
  | { type: 'closeCode' }
  | { type: 'digit'; digit: string }
  | { type: 'delete' }
  | { type: 'scanned' }
  | { type: 'linked' }
  | { type: 'scanTyped'; value: string }
  | { type: 'verdict'; result: 'joined' | JoinError }
  | { type: 'retry' }
  | { type: 'reset' };

export const initialJoinState: JoinState = {
  mode: 'scan',
  cameraOn: false,
  value: '',
  busy: false,
  locked: false,
  error: null,
  shakeCount: 0,
  accepted: false,
};

export function joinReducer(state: JoinState, action: JoinAction): JoinState {
  switch (action.type) {
    case 'cameraOn':
      return state.cameraOn ? state : { ...state, cameraOn: true };

    case 'cameraOff':
      return state.cameraOn ? { ...state, cameraOn: false } : state;

    case 'openCode':
      if (state.mode === 'code' || state.locked || state.busy || state.accepted) return state;
      return { ...state, mode: 'code', cameraOn: false, value: '', error: null };

    case 'closeCode':
      if (state.mode === 'scan' || state.busy || state.accepted) return state;
      return { ...state, mode: 'scan', value: '', error: null };

    case 'digit': {
      if (state.mode !== 'code' || state.busy || state.value.length >= JOIN_CODE_LENGTH) {
        return state;
      }
      const value = state.value + action.digit;
      return { ...state, value, error: null, busy: value.length === JOIN_CODE_LENGTH };
    }

    case 'delete':
      if (state.mode !== 'code' || state.busy || state.value === '') return state;
      return { ...state, value: state.value.slice(0, -1), error: null };

    case 'scanned':
      if (state.mode !== 'scan' || !state.cameraOn || state.busy || state.accepted) return state;
      return { ...state, locked: true, busy: true, value: '', error: null };

    case 'linked':
      if ((state.mode !== 'scan' && !canRetry(state)) || state.busy || state.accepted) return state;
      return {
        ...state,
        mode: 'scan',
        cameraOn: false,
        locked: true,
        busy: true,
        value: '',
        error: null,
      };

    case 'scanTyped':
      return state.locked ? { ...state, value: action.value } : state;

    case 'verdict':
      if (action.result === 'joined') return { ...state, accepted: true, error: null };
      if (action.result === 'unreachable' && state.value.length === JOIN_CODE_LENGTH) {
        return {
          ...state,
          mode: 'code',
          cameraOn: false,
          locked: false,
          error: 'unreachable',
          busy: false,
        };
      }
      return {
        ...state,
        error: action.result,
        shakeCount: action.result === 'wrongCode' ? state.shakeCount + 1 : state.shakeCount,
      };

    case 'retry':
      if (!canRetry(state)) return state;
      return { ...state, busy: true, error: null };

    case 'reset':
      if (state.accepted) return state;
      return { ...state, value: '', busy: false, locked: false };
  }
}

export function completedCode(before: JoinState, after: JoinState): string | null {
  return after.busy && !before.busy && after.mode === 'code' ? after.value : null;
}

export function canRetry(state: JoinState): boolean {
  return (
    state.mode === 'code' &&
    state.error === 'unreachable' &&
    !state.busy &&
    state.value.length === JOIN_CODE_LENGTH
  );
}
