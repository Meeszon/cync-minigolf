import { useEffect, useRef } from 'react';
import type { TextInputChangeEvent } from 'react-native';

import { typedName } from '@/domain';

export function useNameTyping(onType: (text: string) => void) {
  const latest = useRef(onType);
  const waiting = useRef(false);
  useEffect(() => {
    latest.current = onType;
  }, [onType]);

  return {
    onChange: (event: TextInputChangeEvent) => {
      const input = event.target as unknown as HTMLInputElement;
      const { isComposing } = event.nativeEvent as unknown as InputEvent;
      onType(isComposing ? input.value : typedName(input.value));
      if (!isComposing || waiting.current) return;
      waiting.current = true;
      input.addEventListener(
        'compositionend',
        () => {
          waiting.current = false;
          latest.current(typedName(input.value));
        },
        { once: true },
      );
    },
  };
}
