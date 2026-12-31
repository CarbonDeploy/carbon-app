import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAIN_ID, IS_TENDERLY_FORK } from 'libs/wagmi/wagmi.constants';
import {
  useConnect,
  useDisconnect,
  Config,
  useConnectorClient,
  useAccount,
  useAccountEffect,
  type Connector,
} from 'wagmi';
import { type ConnectErrorType, type DisconnectErrorType } from '@wagmi/core';
import { useWalletScreening } from './useWalletScreening';
import { lsService } from 'services/localeStorage';
import { errorMessages } from './wagmi.utils';
import { clientToSigner } from './ethers';
import { getUncheckedSigner } from 'utils/tenderly';
import { carbonEvents } from 'services/events';
import { redirectSafeWallet } from './connectors';
import { JsonRpcSigner } from 'ethers';

type Props = {
  imposterAccount?: string;
  setImposterAccount: (account?: string) => void;
};

export const useWagmiUser = ({
  imposterAccount,
  setImposterAccount,
}: Props) => {
  const {
    address: walletAccount,
    chainId: accountChainId,
    connector: currentConnector,
  } = useAccount();

  const [isUncheckedSigner, _setIsUncheckedSigner] = useState(
    lsService.getItem('isUncheckedSigner') || false,
  );
  const { connectAsync } = useConnect();
  const { disconnectAsync } = useDisconnect();

  const setIsUncheckedSigner = (value: boolean) => {
    _setIsUncheckedSigner(value);
    lsService.setItem('isUncheckedSigner', value);
  };

  const user = imposterAccount || walletAccount;

  const chainId = CHAIN_ID;

  const isSupportedNetwork = !accountChainId || accountChainId === chainId;

  // Always screen the connected wallet: debug settings (imposter, Tenderly) must not hide it
  const signingAccount = walletAccount || user;
  const screening = useWalletScreening(signingAccount);

  // On another network this fails and isn't retried, so wait for the switch
  const { data: client } = useConnectorClient<Config>({
    chainId,
    query: { enabled: isSupportedNetwork },
  });

  const [signer, setSigner] = useState<JsonRpcSigner>();
  useEffect(() => {
    if (!IS_TENDERLY_FORK || !isUncheckedSigner) {
      // A signer can't be created while the wallet is on another network, so wait for the switch
      if (!client || !isSupportedNetwork) return;
      // Switching accounts quickly must not leave the previous account's signer in place
      let isCurrent = true;
      clientToSigner(client)
        .then((signer) => isCurrent && setSigner(signer))
        .catch((error) => console.error('Wallet signer not ready', error));
      return () => {
        isCurrent = false;
      };
    } else if (user) {
      setSigner(getUncheckedSigner(user));
    }
  }, [client, user, isUncheckedSigner, isSupportedNetwork]);

  const isManualConnection = useRef(false);
  const oldUser = useRef(user);
  useEffect(() => {
    if (user !== oldUser.current && !!user) {
      // User changed current address
      oldUser.current = user;
    }
  }, [user, currentConnector?.name]);
  useAccountEffect({
    onConnect(data) {
      if (isManualConnection.current) {
        isManualConnection.current = false;
        carbonEvents.wallet.walletConnect({
          address: data.address,
          name: data.connector.name,
        });
      } else {
        carbonEvents.wallet.walletConnected({
          address: data.address,
          name: data.connector.name,
        });
        redirectSafeWallet(chainId, accountChainId);
      }
      if (window?.OneTrust) {
        window?.OneTrust?.AllowAll();
        window?.OneTrust?.Close();
      }
      oldUser.current = data.address;
    },
    onDisconnect() {
      if (isManualConnection.current) {
        carbonEvents.wallet.walletDisconnect({
          address: user,
        });
        isManualConnection.current = false;
      } else {
        carbonEvents.wallet.walletDisconnected(undefined);
      }
      oldUser.current = undefined;
    },
  });

  const connect = useCallback(
    /**
     * Asynchronously connects to the connector in the input
     * @param {Connector} connector  Connector to connect to
     */
    async (connector: Connector) => {
      isManualConnection.current = true;
      try {
        await connectAsync(
          { connector, chainId },
          {
            onError: (error: ConnectErrorType) => {
              isManualConnection.current = false;
              console.error(`Error connecting ${connector.name}` + error);
            },
          },
        );
      } catch (error: any) {
        // Attempt to disconnect
        await disconnectAsync({ connector });
        const codeErrorMessage = error?.code ? errorMessages[error?.code] : '';
        throw new Error(codeErrorMessage || error.message);
      }
    },
    [connectAsync, chainId, disconnectAsync],
  );

  const disconnect = useCallback(
    /**
     * Asynchronously disconnects from the last connected connector
     */
    async () => {
      isManualConnection.current = true;
      try {
        await disconnectAsync(
          {},
          {
            onError: (error: DisconnectErrorType) => {
              isManualConnection.current = false;
              console.error(`Error disconnecting` + error);
            },
            onSettled: () => {
              setImposterAccount();
            },
          },
        );
      } catch (error: any) {
        const codeErrorMessage = error?.code ? errorMessages[error?.code] : '';
        throw new Error(codeErrorMessage || error.message);
      }
    },
    [disconnectAsync, setImposterAccount],
  );

  // `signer` updates a moment after the account does, so make sure it's the one we checked
  const canSign =
    screening.isCleared &&
    signer?.address.toLowerCase() === signingAccount?.toLowerCase();

  return {
    user,
    // Every transaction needs the signer, so withholding it blocks them all
    signer: canSign ? signer : undefined,
    currentConnector,
    connect,
    disconnect,
    isUserBlocked: screening.isBlocked,
    isScreeningError: screening.isError,
    retryScreening: screening.retry,
    isUncheckedSigner,
    setIsUncheckedSigner,
    isSupportedNetwork,
    accountChainId,
  };
};
