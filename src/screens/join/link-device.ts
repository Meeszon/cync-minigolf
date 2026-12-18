import type { PageLocation } from './join-link-view';

export interface LinkDevice {
  appleWeb: boolean;
  page: PageLocation | null;
}

export function linkDevice(): LinkDevice {
  return { appleWeb: false, page: null };
}
