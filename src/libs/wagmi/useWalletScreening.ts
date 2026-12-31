import { useQuery } from '@tanstack/react-query';
import { isAccountBlocked } from 'utils/restrictedAccounts';
import { carbonApi } from 'utils/carbonApi';

/** A wallet can only sign while it is `cleared`: the last answer said so and is recent */
export const useWalletScreening = (user?: string) => {
  const query = useQuery({
    queryKey: ['wallet-screening', user?.toLowerCase()],
    queryFn: () => carbonApi.screenWallet(user!),
    enabled: !!user,
    refetchInterval: 5 * 60 * 1000,
    // An answer this old no longer counts, e.g. after the computer slept
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
  const isBlocked = isAccountBlocked(user) || query.data === true;
  const isCleared = !isBlocked && !query.isStale && query.data === false;
  return {
    isBlocked,
    isCleared,
    // A failed recheck doesn't interrupt the user until the last answer expires
    isError: !isBlocked && !isCleared && query.isError,
    retry: query.refetch,
  };
};
