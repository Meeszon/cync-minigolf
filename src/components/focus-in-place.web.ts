interface Focusable {
  focus(): void;
}

// A field still sliding in sits off-screen: a plain focus would scroll #root to show it.
export function focusInPlace(target: Focusable | null): void {
  (target as unknown as HTMLElement | null)?.focus({ preventScroll: true });
}
