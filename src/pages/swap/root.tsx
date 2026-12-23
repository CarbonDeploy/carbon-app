import { OpenOceanWidget } from '@openocean.finance/widget';
import type { WidgetConfig } from '@openocean.finance/widget';
import './root.css';
import { memo, useRef, useState, useEffect } from 'react';
import { WagmiContext } from 'wagmi';

// Memoized widget wrapper to prevent unnecessary re-renders
const MemoizedOpenOceanWidget = memo(OpenOceanWidget);

// Component that resets wagmi context so widget uses its own wallet management
const WagmiContextReset = ({ children }: { children: React.ReactNode }) => {
  return (
    <WagmiContext.Provider value={null as any}>
      {children}
    </WagmiContext.Provider>
  );
};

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
  chains: {
    // Left out because OpenOcean lists them with null metamask/nativeToken, and one such chain crashes WalletConnect:
    // Harmony 1666600000, Metis 1088, Kava 2222, Telos 40, Manta 169, TAC 239
    allow: [
      56, 1, 1151111081099710, 42161, 10, 324, 137, 43114, 250, 146, 80094,
      8453, 59144, 534352, 81457, 34443, 5000, 130, 999, 14, 1923, 1101, 100,
      30, 1329, 204, 42220, 1625, 33139, 25, 1313161554, 1285, 10143, 999, 9745,
      98866, 20000000000001,
    ],
  },
  defaultChain: 56,
  defaultFromToken: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  defaultToToken: '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d',
};

export const SwapPage = () => {
  // Delay render to avoid hydration flicker
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Create config with stable walletConfig only once
  const widgetConfig = useRef<WidgetConfig>({
    ...staticWidgetConfig,
    walletConfig: {
      walletConnect: {
        projectId: '58ec9bbdd29b5b2520b2a13587f00474',
      },
      coinbase: {
        appName: 'DNA',
      },
    },
  }).current;

  return (
    <div className="swap-widget mx-auto flex w-full justify-center py-16 px-16 md:py-32 md:px-0">
      <div className="overflow-hidden rounded-2xl surface border border-white/20 w-full max-w-[520px]">
        <div className="p-12 md:p-24">
          {isMounted ? (
            <WagmiContextReset>
              <MemoizedOpenOceanWidget integrator="DNA" config={widgetConfig} />
            </WagmiContextReset>
          ) : (
            <div className="h-[500px]" />
          )}
        </div>
      </div>
    </div>
  );
};
