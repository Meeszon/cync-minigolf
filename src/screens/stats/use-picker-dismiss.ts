import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/** While open, Android's back and a keyboard's Escape (web) close it instead of leaving. */
export function usePickerDismiss(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    if (Platform.OS !== 'web' || typeof document === 'undefined') return () => back.remove();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      back.remove();
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
}
