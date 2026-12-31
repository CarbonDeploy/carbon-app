import { afterEach, expect, test } from 'vitest';
import { lsService } from 'services/localeStorage';
import bscDev from './bsc/development';
import bscProd from './bsc/production';
import { handleConfigOverrides } from './utils';

afterEach(() => localStorage.clear());

test('a saved override works in development but never on the live site', () => {
  lsService.setItem('configOverride', { appName: 'X', mode: 'development' });
  expect(handleConfigOverrides(bscDev).appName).toBe('X');
  expect(handleConfigOverrides(bscProd)).toEqual(bscProd);
});
