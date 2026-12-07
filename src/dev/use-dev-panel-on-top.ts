import { usePathname } from 'expo-router';

/** DEV TOOL: the dev panel is the page on top (its routes live under /dev). */
export function useDevPanelOnTop(): boolean {
  return usePathname().startsWith('/dev');
}
