import { afterEach, describe, expect, test, vi } from 'vitest';
import { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useWalletScreening } from './useWalletScreening';

const USER = '0x' + 'b'.repeat(40);

const render = (body: string, status = 200) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, { status })),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useWalletScreening(USER), { wrapper }).result;
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('useWalletScreening', () => {
  test('clears a wallet only after the check answers', async () => {
    const result = render('{"blocked":false}');
    expect(result.current.isCleared).toBe(false);
    await waitFor(() => expect(result.current.isCleared).toBe(true));
  });

  test('stops trusting an old answer while the next check hangs', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const result = render('{"blocked":false}');
    await waitFor(() => expect(result.current.isCleared).toBe(true));
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    await act(() => vi.advanceTimersByTimeAsync(11 * 60 * 1000));
    expect(result.current.isCleared).toBe(false);
  });

  test('keeps a recent answer through a short outage, then stops trusting it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const result = render('{"blocked":false}');
    await waitFor(() => expect(result.current.isCleared).toBe(true));
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 503 }));
    await act(() => vi.advanceTimersByTimeAsync(6 * 60 * 1000));
    expect(result.current).toMatchObject({ isCleared: true, isError: false });
    await act(() => vi.advanceTimersByTimeAsync(5 * 60 * 1000));
    expect(result.current).toMatchObject({ isCleared: false, isError: true });
  });

  test('blocks a sanctioned wallet', async () => {
    const result = render('{"blocked":true}');
    await waitFor(() => expect(result.current.isBlocked).toBe(true));
    expect(result.current.isCleared).toBe(false);
  });

  test.each([
    ['the web page instead of an answer', '<!doctype html>', 200],
    ['an outage', '{"error":"Sanctions list unavailable"}', 503],
    ['an unexpected answer', '{}', 200],
  ])('does not clear a wallet on %s', async (_, body, status) => {
    const result = render(body, status);
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.isCleared).toBe(false);
  });
});
