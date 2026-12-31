import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { SwapPage } from './root';

const wagmi = vi.hoisted(() => ({ current: {} }));
vi.mock('libs/wagmi', async (original) => ({
  ...(await original<object>()),
  useWagmi: () => wagmi.current,
}));
vi.mock('hooks/useModal', () => ({ useModal: () => ({ openModal: vi.fn() }) }));
vi.mock('@openocean.finance/widget', () => ({
  OpenOceanWidget: () => <p>swap widget</p>,
}));
afterEach(cleanup);

const isWidgetShown = (state: object) => {
  wagmi.current = { isSupportedNetwork: true, ...state };
  render(<SwapPage />);
  return !!screen.queryByText('swap widget');
};

test('shows the widget to visitors and to cleared wallets', () => {
  expect(isWidgetShown({})).toBe(true);
  cleanup();
  expect(isWidgetShown({ user: '0x1', signer: {} })).toBe(true);
});

test.each([
  ['is still being checked', {}],
  ['is blocked', { isUserBlocked: true }],
  ['could not be checked', { isScreeningError: true }],
  ['is on another network', { signer: {}, isSupportedNetwork: false }],
])('hides the widget when the wallet %s', (_, state) => {
  expect(isWidgetShown({ user: '0x1', ...state })).toBe(false);
});
