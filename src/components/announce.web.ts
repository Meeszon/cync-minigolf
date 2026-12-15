let region: HTMLElement | null = null;

function liveRegion(): HTMLElement {
  if (region) return region;
  region = document.createElement('div');
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  // Visually hidden, still read.
  region.style.cssText =
    'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
  document.body.appendChild(region);
  return region;
}

/** Has the screen reader say a message; react-native-web's announceForAccessibility does nothing. */
export function announce(message: string): void {
  if (typeof document === 'undefined') return;
  const live = liveRegion();
  // Emptied first, so the same message twice is read twice.
  live.textContent = '';
  setTimeout(() => {
    live.textContent = message;
  }, 50);
}
