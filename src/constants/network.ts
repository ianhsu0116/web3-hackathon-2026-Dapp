export const FUJI_CHAIN_ID = 43113;
export const FUJI_CHAIN_ID_HEX = "0xa869";

export const FUJI_RPC_URL = (import.meta.env.VITE_FUJI_RPC_URL as string | undefined) ?? "";

export const FUJI_NETWORK_PARAMS = {
  chainId: FUJI_CHAIN_ID_HEX,
  chainName: "Avalanche Fuji Testnet",
  nativeCurrency: {
    name: "AVAX",
    symbol: "AVAX",
    decimals: 18,
  },
  rpcUrls: [FUJI_RPC_URL],
  blockExplorerUrls: ["https://testnet.snowtrace.io"],
};

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined ?? "";

export const REGISTRATION_DEPOSIT = "0.01"; // AVAX
