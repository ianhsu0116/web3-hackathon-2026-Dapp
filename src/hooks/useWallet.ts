import { useState, useEffect, useCallback } from "react";
import { BrowserProvider, JsonRpcSigner } from "ethers";
import { FUJI_CHAIN_ID, FUJI_CHAIN_ID_HEX, FUJI_NETWORK_PARAMS } from "../constants/network";

export type WalletState = {
  account: string | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
  error: string | null;
};

export function useWallet(): WalletState {
  const [account, setAccount] = useState<string | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkNetwork = useCallback(async (prov: BrowserProvider) => {
    const network = await prov.getNetwork();
    return Number(network.chainId) === FUJI_CHAIN_ID;
  }, []);

  const switchToFuji = useCallback(async () => {
    const eth = (window as unknown as { ethereum: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI_CHAIN_ID_HEX }],
      });
    } catch (switchError: unknown) {
      // Chain not added yet — add it
      const err = switchError as { code: number };
      if (err.code === 4902) {
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [FUJI_NETWORK_PARAMS],
        });
      } else {
        throw switchError;
      }
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setIsConnecting(true);
    try {
      const eth = (window as unknown as { ethereum?: unknown }).ethereum;
      if (!eth) {
        setError("No Web3 wallet detected. Please install MetaMask or Core Wallet.");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const prov = new BrowserProvider(eth as any);
      await prov.send("eth_requestAccounts", []);

      const correct = await checkNetwork(prov);
      if (!correct) {
        await switchToFuji();
      }

      // Re-instantiate after potential chain switch and verify the network
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const freshProv = new BrowserProvider(eth as any);
      const verified = await checkNetwork(freshProv);
      if (!verified) {
        setError("Failed to switch to Fuji — please switch manually in your wallet.");
        return;
      }
      const sign = await freshProv.getSigner();
      const addr = await sign.getAddress();

      setProvider(freshProv);
      setSigner(sign);
      setAccount(addr);
      setIsCorrectNetwork(true);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message ?? "Failed to connect wallet.");
    } finally {
      setIsConnecting(false);
    }
  }, [checkNetwork, switchToFuji]);

  // Listen to account and chain changes
  useEffect(() => {
    const eth = (window as unknown as { ethereum?: { on: (event: string, cb: (...args: unknown[]) => void) => void; removeListener: (event: string, cb: (...args: unknown[]) => void) => void } }).ethereum;
    if (!eth) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const accs = accounts as string[];
      if (accs.length === 0) {
        setAccount(null);
        setProvider(null);
        setSigner(null);
        setIsCorrectNetwork(false);
      } else {
        // Rebuild provider and signer for the new account and revalidate network.
        // Wrap in void because the event handler cannot be async.
        void (async () => {
          try {
            const eth = (window as unknown as { ethereum?: unknown }).ethereum;
            if (!eth) return;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const prov = new BrowserProvider(eth as any);
            const correct = await checkNetwork(prov);
            if (!correct) {
              setProvider(null);
              setSigner(null);
              setAccount(null);
              setIsCorrectNetwork(false);
              setError("Switched to an account on the wrong network. Please reconnect.");
              return;
            }
            const sign = await prov.getSigner();
            const addr = await sign.getAddress();
            setProvider(prov);
            setSigner(sign);
            setAccount(addr);
            setIsCorrectNetwork(true);
            setError(null);
          } catch {
            setProvider(null);
            setSigner(null);
            setAccount(null);
            setIsCorrectNetwork(false);
          }
        })();
      }
    };

    const handleChainChanged = () => {
      // Reload is the safest approach on chain change
      window.location.reload();
    };

    eth.on("accountsChanged", handleAccountsChanged);
    eth.on("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener("accountsChanged", handleAccountsChanged);
      eth.removeListener("chainChanged", handleChainChanged);
    };
  }, [checkNetwork]);

  return {
    account,
    provider,
    signer,
    isConnected: !!account && isCorrectNetwork,
    isCorrectNetwork,
    isConnecting,
    connect,
    error,
  };
}
