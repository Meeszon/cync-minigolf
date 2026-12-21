interface Focusable {
  focus(): void;
}

export function focusInPlace(target: Focusable | null): void {
  target?.focus();
}
