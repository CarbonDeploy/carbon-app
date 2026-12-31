import { beforeEach, expect, test, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useWagmiUser } from './useWagmiUser';

const REAL = '0x' + 'a'.repeat(40);
const OTHER = '0x' + 'b'.repeat(40);
const BSC = 56;

const state = vi.hoisted(() => ({
  account: {} as { address?: string; chainId?: number },
  listed: '',
  unchecked: false,
}));
vi.mock('wagmi', async (original) => ({
  ...(await original<object>()),
  useAccount: () => state.account,
  useConnect: () => ({}),
  useDisconnect: () => ({}),
  useAccountEffect: () => {},
  useConnectorClient: () => ({ data: state.account.address }),
}));
vi.mock('./wagmi.constants', async (original) => ({
  ...(await original<object>()),
  IS_TENDERLY_FORK: true,
}));
vi.mock('services/localeStorage', () => ({
  lsService: {
    getItem: (key: string) => key === 'isUncheckedSigner' && state.unchecked,
    setItem: () => {},
    removeItem: () => {},
  },
}));
vi.mock('utils/tenderly', async (original) => ({
  ...(await original<object>()),
  getUncheckedSigner: (address: string) => ({ address }),
}));
vi.mock('./ethers', () => ({
  getEthersProvider: () => {},
  // Like ethers, refuse while the wallet is on another network
  clientToSigner: async (address: string) => {
    if (state.account.chainId !== 56) throw new Error('network changed');
    return { address };
  },
}));
vi.mock('./useWalletScreening', () => ({
  useWalletScreening: (user?: string) => ({
    isBlocked: user === state.listed,
    isCleared: !!user && user !== state.listed,
  }),
}));

const render = (imposterAccount?: string) =>
  renderHook(() =>
    useWagmiUser({ imposterAccount, setImposterAccount: () => {} }),
  );

beforeEach(() => {
  state.account = { address: REAL, chainId: BSC };
  state.listed = '';
  state.unchecked = false;
});

test('a cleared wallet can sign', async () => {
  const { result } = render();
  await waitFor(() => expect(result.current.signer?.address).toBe(REAL));
});

test('debug settings cannot hide a listed wallet', async () => {
  state.listed = REAL;
  state.unchecked = true;
  const { result } = render(OTHER);
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(result.current.isUserBlocked).toBe(true);
  expect(result.current.signer).toBeUndefined();
});

test('can sign after switching to the right network, without a reload', async () => {
  state.account = { address: REAL, chainId: 1 };
  const { result, rerender } = render();
  expect(result.current.isSupportedNetwork).toBe(false);
  expect(result.current.signer).toBeUndefined();
  state.account = { address: REAL, chainId: BSC };
  rerender();
  await waitFor(() => expect(result.current.signer?.address).toBe(REAL));
});
