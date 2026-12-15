/** Takes away public/index.html's static splash once the app draws its own loading view. */
export function removePageSplash(): void {
  document.getElementById('splash')?.remove();
}
