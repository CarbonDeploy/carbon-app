import { beforeEach, expect, test, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useCloseModalsOnAccountChange } from './useCloseModalsOnAccountChange';

const setModalsOpen = vi.hoisted(() => vi.fn());
vi.mock('store', () => ({ useStore: () => ({ modals: { setModalsOpen } }) }));
beforeEach(() => setModalsOpen.mockClear());

test.each([
  ['switching account', 'A', 'B', 1],
  ['disconnecting', 'A', undefined, 1],
  ['connecting', undefined, 'A', 0],
  ['no change', 'A', 'A', 0],
])('%s', (_, from, to, closed) => {
  const { rerender } = renderHook((u) => useCloseModalsOnAccountChange(u), {
    initialProps: from as string | undefined,
  });
  rerender(to);
  expect(setModalsOpen).toHaveBeenCalledTimes(closed);
});
