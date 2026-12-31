import { useWagmi } from 'libs/wagmi';
import { ErrorWrapper } from 'components/core/error/ErrorWrapper';
import IconWarning from 'assets/icons/warning.svg?react';

export const ErrorWalletScreening = () => {
  const { disconnect, retryScreening } = useWagmi();

  return (
    <ErrorWrapper
      icon={<IconWarning />}
      title="Wallet Check Unavailable"
      text="We couldn't complete the compliance check for this wallet, so trading is paused. Please try again."
      variant="error"
    >
      <button
        className="btn-on-surface text-14"
        onClick={() => retryScreening()}
      >
        Try Again
      </button>
      <button className="btn-on-surface text-14" onClick={disconnect}>
        Logout
      </button>
    </ErrorWrapper>
  );
};
