import type { WalletState } from "../hooks/useWallet";

type Props = Pick<WalletState, "account" | "isConnected" | "isCorrectNetwork" | "isConnecting" | "connect" | "error">;

function truncateAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function WalletConnect({ account, isConnected, isCorrectNetwork, isConnecting, connect, error }: Props) {
  return (
    <div className="flex items-center gap-3">
      {account && (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              isCorrectNetwork
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
            }`}
          >
            {isCorrectNetwork ? "Fuji Testnet" : "Wrong Network"}
          </span>
          <span className="font-mono text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-lg">
            {truncateAddress(account)}
          </span>
        </div>
      )}

      {!isConnected && (
        <button
          onClick={connect}
          disabled={isConnecting}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
        >
          {isConnecting ? "Connecting…" : "Connect Wallet"}
        </button>
      )}

      {error && (
        <span className="text-xs text-red-500 dark:text-red-400 max-w-xs truncate" title={error}>
          {error}
        </span>
      )}
    </div>
  );
}
