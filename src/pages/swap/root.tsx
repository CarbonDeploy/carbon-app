import { OpenOceanWidget } from '@openocean.finance/widget';
import type { WidgetConfig } from '@openocean.finance/widget';
import './root.css';
import { memo, useRef, useState, useEffect } from 'react';
import { useWagmi } from 'libs/wagmi';
import { useModal } from 'hooks/useModal';
import { ErrorUnsupportedNetwork } from 'components/core/error/ErrorUnsupportedNetwork';
import { ErrorUserBlocked } from 'components/core/error/ErrorUserBlocked';
import { ErrorWalletScreening } from 'components/core/error/ErrorWalletScreening';

// Memoized widget wrapper to prevent unnecessary re-renders
const MemoizedOpenOceanWidget = memo(OpenOceanWidget);

// Static config object - defined outside component to prevent recreation
const staticWidgetConfig: WidgetConfig = {
  integrator: 'DNA',
  variant: 'compact',
  subvariant: 'split',
  appearance: 'dark',
  referrer: {
    address: '0x2157A23bB2A40bcE7A6678Cb853fCb49f858b418',
    fee: '0.25',
  },
  slippage: 0.01,
  theme: {
    palette: {
      primary: {
        main: '#5FF0CC',
      },
      secondary: {
        main: '#82D4FF',
      },
      background: {
        default: 'rgba(0, 0, 0, 0)',
        paper: 'rgb(17, 31, 36)',
      },
      text: {
        primary: '#FFFFFF',
        secondary: 'rgba(255, 255, 255, 0.64)',
      },
      grey: {
        200: 'rgba(255, 255, 255, 0.08)',
        300: 'rgba(255, 255, 255, 0.16)',
        700: 'rgba(255, 255, 255, 0.32)',
        800: 'rgba(255, 255, 255, 0.48)',
      },
    },
    shape: {
      borderRadius: 16,
      borderRadiusSecondary: 16,
      borderRadiusTertiary: 24,
    },
    typography: {
      fontFamily: 'Carbon-Text, Carbon-Title, system-ui, sans-serif',
    },
    container: {
      background: 'transparent',
      borderRadius: 'inherit',
      border: 'none',
      boxShadow: 'none',
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundColor: 'rgba(12, 15, 25, 0.4)',
            border: '1px solid transparent',
            boxShadow: 'inset 0 0 10px rgba(12, 15, 25, 1)',
          },
        },
      },
      MuiInputCard: {},
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: 0,
            padding: 0,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: '999px',
            textTransform: 'none',
          },
        },
      },
      MuiTypography: {
        styleOverrides: {
          root: {
            color: 'inherit',
            fontFamily: 'Carbon-Text, system-ui, sans-serif',
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: '12px',
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
          },
        },
      },
    },
  },
  // The widget uses the site's own wallet, which only supports this chain and has passed the sanctions check
  chains: { allow: [56] },
  // We can't screen a wallet typed in as the receiver, and the site has its own wallet menu
  hiddenUI: ['toAddress', 'walletMenu'],
  defaultChain: 56,
  // The widget lists BNB under this address. With any other, it can't find the wallet's balance
  defaultFromToken: '0x0000000000000000000000000000000000000000',
  defaultToToken: '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d',
};

export const SwapPage = () => {
  const wagmi = useWagmi();
  const { openModal } = useModal();
  // Delay render to avoid hydration flicker
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Create config with stable walletConfig only once
  const widgetConfig = useRef<WidgetConfig>({
    ...staticWidgetConfig,
    walletConfig: { onConnect: () => openModal('wallet') },
  }).current;

  // This page skips the checks in MainContent
  if (!wagmi.isSupportedNetwork) return <ErrorUnsupportedNetwork />;
  if (wagmi.isUserBlocked) return <ErrorUserBlocked />;
  if (wagmi.isScreeningError) return <ErrorWalletScreening />;

  // The widget signs with the connected wallet directly, so only show it once that wallet is cleared
  const isChecking = !!wagmi.user && !wagmi.signer;

  return (
    <div className="swap-widget mx-auto flex w-full justify-center py-16 px-16 md:py-32 md:px-0">
      <div className="overflow-hidden rounded-2xl surface border border-white/20 w-full max-w-[520px]">
        <div className="p-12 md:p-24">
          {isMounted && !isChecking ? (
            <MemoizedOpenOceanWidget integrator="DNA" config={widgetConfig} />
          ) : (
            <div className="h-[500px] grid place-items-center" role="status">
              {isChecking && 'Checking your wallet...'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
