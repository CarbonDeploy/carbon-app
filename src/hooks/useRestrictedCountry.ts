import { useCallback } from 'react';
import { carbonApi } from 'utils/carbonApi';
import { useModal } from './useModal';

export const useRestrictedCountry = () => {
  const { openModal } = useModal();
  /** Return true if check pass, else open modal & return false */
  const checkRestriction = useCallback(async () => {
    try {
      const isBlocked = await carbonApi.getCheck();
      if (!isBlocked) return true;
      openModal('restrictedCountry');
    } catch (error) {
      console.error(error);
      openModal('genericInfo', {
        variant: 'warning',
        title: 'Location Check Unavailable',
        text: 'We could not check your location. Please try again in a moment.',
        buttonLabel: 'OK',
        onConfirm: () => {},
      });
    }
    return false;
  }, [openModal]);
  return { checkRestriction };
};
