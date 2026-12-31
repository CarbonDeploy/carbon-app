import { afterEach, expect, test, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRestrictedCountry } from './useRestrictedCountry';

const openModal = vi.hoisted(() => vi.fn());
vi.mock('./useModal', () => ({ useModal: () => ({ openModal }) }));
afterEach(() => {
  vi.unstubAllGlobals();
  openModal.mockClear();
});

test.each([
  ['allowed', async () => new Response('false'), true, undefined],
  ['blocked', async () => new Response('true'), false, 'restrictedCountry'],
  ['a web page', async () => new Response('<html>'), false, 'genericInfo'],
  [
    'an unexpected answer',
    async () => new Response('{}'),
    false,
    'genericInfo',
  ],
  ['an outage', () => Promise.reject(new Error('down')), false, 'genericInfo'],
])('%s', async (_, fetch, allowed, modal) => {
  vi.stubGlobal('fetch', fetch);
  const { result } = renderHook(() => useRestrictedCountry());
  expect(await result.current.checkRestriction()).toBe(allowed);
  expect(openModal.mock.calls[0]?.[0]).toBe(modal);
});
