/** Lets pending promises and storage reads finish. */
export const settle = () => new Promise<void>((resolve) => setImmediate(resolve));
