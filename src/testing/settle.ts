export const settle = () => new Promise<void>((resolve) => setImmediate(resolve));
