import { typedName } from '@/domain';

// iOS doesn't tell JS when an input method is composing, and rewriting the value then ends it:
// these signs only occur in its unfinished text (pinyin's narrow space, dead keys, bopomofo tones).
const COMPOSING = /[\u2006´¨˜¸˙]/;

export function useNameTyping(onType: (text: string) => void) {
  return {
    onChangeText: (text: string) => onType(COMPOSING.test(text) ? text : typedName(text)),
  };
}
