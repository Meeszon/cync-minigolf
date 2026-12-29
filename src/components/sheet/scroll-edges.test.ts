import { scrollEdges } from './scroll-edges';

it('fades only the edges that hide something', () => {
  expect(scrollEdges(0, 0)).toEqual({ top: 0, bottom: 0 });
  expect(scrollEdges(0, 200)).toEqual({ top: 0, bottom: 1 });
  expect(scrollEdges(100, 200)).toEqual({ top: 1, bottom: 1 });
  expect(scrollEdges(200, 200)).toEqual({ top: 1, bottom: 0 });
});
