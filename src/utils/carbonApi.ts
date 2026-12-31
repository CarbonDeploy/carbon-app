import {
  SimulatorAPIParams,
  SimulatorReturnNew,
} from 'libs/queries/extApi/simulator';
import {
  TokenPriceHistoryResult,
  TokenPriceHistorySearch,
} from 'libs/queries/extApi/tokenPrice';
import config from 'config';
import {
  QueryActivityParams,
  ServerActivity,
  ServerActivityMeta,
} from 'libs/queries/extApi/activity';
import { lsService } from 'services/localeStorage';
import { Trending } from 'libs/queries/extApi/tradeCount';
import { Reward } from 'libs/queries/extApi/rewards';
import { PairROI } from 'libs/queries/extApi/roi';

import { Token } from 'libs/tokens';
import { StrategyAPIResult } from 'libs/queries/extApi/strategy';

interface MarketRate {
  data: { USD: number };
}

const get = async <T>(
  endpoint: string,
  params: object = {},
  abortSignal?: AbortSignal,
): Promise<T> => {
  const api = lsService.getItem('carbonApi') || config.carbonApi;
  const url = new URL(api + endpoint);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, value);
    }
  }
  const response = await fetch(url, { signal: abortSignal });
  const result = await response.json();
  if (!response.ok) {
    const error = (result as { error?: string }).error;
    throw new Error(
      error ||
        `Response was not okay. ${response.statusText} response received.`,
    );
  }
  return result as T;
};

const carbonApi = {
  /** Return true if the visitor's location is blocked. Throws if it could not be checked */
  getCheck: async (): Promise<boolean> => {
    if (config.mode === 'development') return false;
    const res = await fetch(`/api/check`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const isBlocked = await res.json();
    if (typeof isBlocked !== 'boolean') {
      throw new Error('Location could not be checked');
    }
    return isBlocked;
  },
  /** Return true if the wallet is sanctioned. Throws if it could not be checked */
  screenWallet: async (address: string): Promise<boolean> => {
    if (config.mode === 'development') return false;
    const res = await fetch(`/api/screen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = (await res.json()) as { blocked?: boolean };
    if (!res.ok || typeof result.blocked !== 'boolean') {
      throw new Error('Wallet could not be checked');
    }
    return result.blocked;
  },
  getTokens: () => {
    return get<Token[]>('tokens');
  },
  getTokensMarketPrice: () => {
    return get<Record<string, number>>('tokens/prices');
  },
  getMarketRateHistory: async (
    params: TokenPriceHistorySearch,
  ): Promise<TokenPriceHistoryResult[]> => {
    return get<TokenPriceHistoryResult[]>('history/prices', params);
  },
  getMarketRate: async (address: string) => {
    const params = { address, convert: ['USD'] };
    const result = await get<MarketRate>('market-rate', params);
    return result.data.USD;
  },
  getSimulator: async (
    params: SimulatorAPIParams,
  ): Promise<SimulatorReturnNew> => {
    return get<SimulatorReturnNew>('simulator/create', params);
  },
  getAllStrategies: () => {
    return get<StrategyAPIResult>('strategies');
  },
  getActivity: async (
    params: QueryActivityParams,
    abortSignal?: AbortSignal,
  ) => {
    return get<ServerActivity[]>('activity', params, abortSignal);
  },
  getActivityMeta: async (params: QueryActivityParams) => {
    return get<ServerActivityMeta>('activity/meta', params);
  },
  getTrending: () => get<Trending>('analytics/trending'),
  getReward: (pair: string) => get<Reward>('merkle/data', { pair }),
  getAllRewards: () => get<Reward[]>('merkle/all-data'),
  getROI: () => get<PairROI[]>('roi'),
};

export { carbonApi };
