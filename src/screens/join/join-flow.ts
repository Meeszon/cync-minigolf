// Join a round as a pure state machine: scanning a QR, or typing the code on the number pad.

import { JOIN_CODE_LENGTH } from './join-code';

export type JoinError = 'wrongCode' | 'unreachable';

export interface JoinFlowState {
  mode: 'scan' | 'code';
  /** The player turned the camera on (it is off on arrival, while typing and in the background). */
  cameraOn: boolean;
  value: string;
  /** A code is being checked, or the boxes are clearing after a wrong one: no input. */
  busy: boolean;
  locked: boolean;
  error: JoinError | null;
  shakeCount: number;
  /** The code was right: the accepted sequence plays, then the next screen. */
  accepted: boolean;
}

export type JoinFlowAction =
  | { type: 'cameraOn' }
  | { type: 'cameraOff' }
  | { type: 'openCode' }
  | { type: 'closeCode' }
  | { type: 'digit'; digit: string }
  | { type: 'delete' }
  /** A QR with a code came into view; its digits then type in with `scanTyped`. */
  | { type: 'scanned' }
  | { type: 'scanTyped'; value: string }
  | { type: 'verdict'; result: 'joined' | JoinError }
  | { type: 'reset' };

export const initialJoinFlow: JoinFlowState = {
  mode: 'scan',
  cameraOn: false,
  value: '',
  busy: false,
  locked: false,
  error: null,
  shakeCount: 0,
  accepted: false,
};

export function joinFlow(state: JoinFlowState, action: JoinFlowAction): JoinFlowState {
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

    case 'scanTyped':
      return state.locked ? { ...state, value: action.value } : state;

    case 'verdict':
      if (action.result === 'joined') return { ...state, accepted: true, error: null };
      return {
        ...state,
        error: action.result,
        shakeCount: action.result === 'wrongCode' ? state.shakeCount + 1 : state.shakeCount,
      };

    case 'reset':
      if (state.accepted) return state;
      return { ...state, value: '', busy: false, locked: false };
  }
}

/** The code to check, when this action fills the last box. */
export function completedCode(before: JoinFlowState, after: JoinFlowState): string | null {
  return after.busy && !before.busy && after.mode === 'code' ? after.value : null;
}
