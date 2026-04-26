export const FUJI_CHAIN_ID = 43113;
export const FUJI_CHAIN_ID_HEX = "0xa869";

export const FUJI_RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";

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

// Replace with the deployed AgentGateway.sol contract address on Fuji
export const CONTRACT_ADDRESS = "0xd4E6B984a7F8ce72B6d15934A9e43293bC302d8a";

export const REGISTRATION_DEPOSIT = "0.01"; // AVAX
