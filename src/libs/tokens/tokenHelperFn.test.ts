import { describe, expect, test } from 'vitest';
import { buildTokenList } from './tokenHelperFn';

describe('buildTokenList', () => {
  test('skips tokens with malformed addresses instead of throwing', () => {
    const good = '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d';
    // Real case from the CoinGecko BSC list: trailing U+2060 word joiner
    const bad = '0x1fb1A43d7531Db6CB5E9853490F929da1c6f5631⁠';
    const tokens = buildTokenList([
      {
        id: 'test',
        name: 'test',
        tokens: [
          { address: bad, symbol: 'BAD', decimals: 18 },
          { address: good.toLowerCase(), symbol: 'GOOD', decimals: 18 },
        ],
      },
    ]);
    expect(tokens.some((t) => t.symbol === 'BAD')).toBe(false);
    expect(tokens.find((t) => t.symbol === 'GOOD')?.address).toBe(good);
  });
});
