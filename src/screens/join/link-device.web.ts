import { isAppleTouch } from './join-link-view';
import type { LinkDevice } from './link-device';

export function linkDevice(): LinkDevice {
  const { href, hostname, port } = window.location;
  const appleWeb = isAppleTouch({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  });
  return { appleWeb, page: { href, hostname, port } };
}
