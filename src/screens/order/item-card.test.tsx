import { act, render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';

import { providersFor } from '@/testing/providers';

import { ItemCard } from './item-card';

let setCount: (n: number) => void = () => {};

function Card() {
  const [count, set] = useState(0);
  useEffect(() => {
    setCount = set;
  }, []);
  return (
    <ItemCard
      item="cola"
      picture="cola"
      name="A very long drink name indeed"
      price="$1"
      count={count}
      countLabel="n"
      onAdd={() => {}}
      onRemove={() => {}}
      label="words"
    />
  );
}

const marginRight = () =>
  Object.assign({}, ...[screen.getByLabelText('words').props.style].flat()).marginRight;

test('the words give the − its room at once, and take it back once it has faded', async () => {
  jest.useFakeTimers();
  await render(<Card />, { wrapper: providersFor() });
  await act(async () => jest.runAllTimers());
  const roomy = marginRight();
  await act(async () => setCount(1));
  const tight = marginRight();
  expect(tight).toBeGreaterThan(roomy);
  await act(async () => setCount(0));
  expect(marginRight()).toBe(tight);
  await act(async () => jest.runAllTimers());
  expect(marginRight()).toBe(roomy);
});
