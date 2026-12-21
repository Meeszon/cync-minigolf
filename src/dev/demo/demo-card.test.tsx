import { act, render } from '@testing-library/react-native';

import { useCardFill } from '@/order/card-fill';

import { DemoCard, TEST_CARD } from './demo-card';

test('fills the test card when the card form opens', async () => {
  await render(<DemoCard />);
  expect(useCardFill.getState().entry).toBeNull();
  expect(useCardFill.getState().prefilled).toBe(true);
  await act(() => useCardFill.setState({ formOpen: true }));
  expect(useCardFill.getState().entry).toEqual(TEST_CARD);
});
