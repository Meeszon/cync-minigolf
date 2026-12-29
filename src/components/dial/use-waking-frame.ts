import { useCallback, useEffect, useRef } from 'react';
import { useFrameCallback, useSharedValue, type FrameInfo } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

export function useWakingFrame(step: (info: FrameInfo) => boolean, focused: boolean): () => void {
  // Bumped per command, so an idle report from an older command doesn't switch off.
  const generation = useRef(0);
  const seenGeneration = useSharedValue(0);
  const frameRef = useRef<ReturnType<typeof useFrameCallback> | null>(null);
  const idle = useCallback((gen: number) => {
    if (gen === generation.current) frameRef.current?.setActive(false);
  }, []);

  const frame = useFrameCallback((info) => {
    'worklet';
    if (!step(info)) scheduleOnRN(idle, seenGeneration.get());
  }, false);
  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);
  useEffect(() => {
    frame.setActive(focused);
  }, [focused, frame]);

  return useCallback(() => {
    generation.current += 1;
    const gen = generation.current;
    scheduleOnUI(() => {
      'worklet';
      seenGeneration.set(gen);
    });
    if (focused) frame.setActive(true);
  }, [focused, frame, seenGeneration]);
}
