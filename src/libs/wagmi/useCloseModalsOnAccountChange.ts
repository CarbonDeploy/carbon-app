import { useEffect, useRef } from 'react';
import { useStore } from 'store';

/** An open confirmation was prepared for one account, so it must not be sent from another */
export const useCloseModalsOnAccountChange = (user?: string) => {
  const { setModalsOpen } = useStore().modals;
  const previous = useRef(user);
  useEffect(() => {
    if (previous.current && previous.current !== user) setModalsOpen([]);
    previous.current = user;
  }, [user, setModalsOpen]);
};
