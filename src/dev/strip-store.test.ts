const mockStorage = {
  getItem: jest.fn<Promise<string | null>, [string]>(),
  setItem: jest.fn<Promise<void>, [string, string]>(() => Promise.resolve()),
};
jest.mock('@react-native-async-storage/async-storage', () => mockStorage);

async function restored(saved: object) {
  mockStorage.getItem.mockResolvedValue(JSON.stringify(saved));
  let store!: typeof import('./strip-store').useStripStore;
  jest.isolateModules(() => {
    store = jest.requireActual<typeof import('./strip-store')>('./strip-store').useStripStore;
  });
  await new Promise((resolve) => setImmediate(resolve));
  return store.getState();
}

describe('the strip store', () => {
  it('starts on 18 holes and saves the hole count with the ball count', async () => {
    const state = await restored({});
    expect(state.holes).toBe(18);
    state.setHoles(9);
    expect(JSON.parse(mockStorage.setItem.mock.calls.at(-1)![1])).toMatchObject({
      ballCount: 4,
      holes: 9,
    });
  });

  it('brings back a saved 9-hole pick, and 18 for anything else', async () => {
    expect((await restored({ holes: 9, ballCount: 3 })).holes).toBe(9);
    expect((await restored({ holes: 12 })).holes).toBe(18);
  });
});
