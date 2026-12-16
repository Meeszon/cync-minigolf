import { StyleSheet } from 'react-native';

const probe = StyleSheet.create({ none: { pointerEvents: 'none' } });

// react-native-web sets 'none' on a view and its children only; native takes the whole subtree.
export function makePointerEventsNoneDeep(): void {
  const resolve = StyleSheet as unknown as (style: unknown) => [string | undefined, unknown];
  const [className] = resolve([probe.none]);
  if (!className) return;
  const selector = className
    .split(' ')
    .map((name) => `.${name}`)
    .join('');
  const sheet = document.createElement('style');
  // Doubled, to outrank a descendant's single-class 'auto !important'.
  sheet.textContent = `${selector}${selector} * { pointer-events: none !important; }`;
  document.head.appendChild(sheet);
}
