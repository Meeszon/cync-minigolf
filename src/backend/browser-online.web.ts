/** Calls back with the browser's online state now and whenever it changes. */
export function followBrowserOnline(onChange: (online: boolean) => void): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  onChange(navigator.onLine);
  window.addEventListener('online', () => onChange(true));
  window.addEventListener('offline', () => onChange(false));
}
