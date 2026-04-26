import { useCallback } from "react";
import { Contract, JsonRpcSigner, BrowserProvider, parseEther, isAddress } from "ethers";
import { AGENT_GATEWAY_ABI } from "../constants/abi";
import { CONTRACT_ADDRESS, REGISTRATION_DEPOSIT } from "../constants/network";

// ── Custom error decoding ─────────────────────────────────────────────────────

const CUSTOM_ERRORS: Record<string, string> = {
  ZeroAddress: "Agent address cannot be zero.",
  AlreadyRegistered: "This agent is already registered.",
  NotRegistered: "This agent is not registered.",
  NotAgentOwner: "You are not the owner of this agent.",
  InsufficientDeposit: `A deposit of ${REGISTRATION_DEPOSIT} AVAX is required.`,
  EmptyScopeArray: "Scope list cannot be empty.",
  RefundFailed: "Deposit refund failed on-chain.",
  LimitExceeded: "On-chain limit exceeded (max 50 domains or 20 scopes per domain).",
  DomainAlreadyRegistered: "This domain is already registered in the protocol.",
  EmptyPermissionsArray: "You must declare at least one permission scope for this domain.",
};

export function decodeContractError(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { reason?: string; data?: string; shortMessage?: string; message?: string };

    // ethers v6 decoded custom error
    if (e.reason) {
      return CUSTOM_ERRORS[e.reason] ?? e.reason;
    }

    // Try to match by data selector
    if (e.data && typeof e.data === "string") {
      for (const [name, msg] of Object.entries(CUSTOM_ERRORS)) {
        if (e.data.startsWith(name)) return msg;
      }
    }

    if (e.shortMessage) return e.shortMessage;
    if (e.message) {
      // Check if any known error name appears in the message
      for (const [name, msg] of Object.entries(CUSTOM_ERRORS)) {
        if (e.message.includes(name)) return msg;
      }
      return e.message;
    }
  }
  return "An unknown error occurred.";
}

// ── Hook ─────────────────────────────────────────────────────────────────────

type ContractHookArgs = {
  signer: JsonRpcSigner | null;
  provider: BrowserProvider | null;
};

export function useContract({ signer, provider }: ContractHookArgs) {
  const readContract = useCallback(() => {
    if (!provider) throw new Error("No provider. Please connect your wallet.");
    return new Contract(CONTRACT_ADDRESS, AGENT_GATEWAY_ABI, provider);
  }, [provider]);

  const writeContract = useCallback(() => {
    if (!signer) throw new Error("No signer. Please connect your wallet.");
    return new Contract(CONTRACT_ADDRESS, AGENT_GATEWAY_ABI, signer);
  }, [signer]);

  // ── Write calls ────────────────────────────────────────────────────────────

  const registerAgent = useCallback(
    async (agentAddress: string) => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = writeContract();
      const tx = await contract.registerAgent(agentAddress, {
        value: parseEther(REGISTRATION_DEPOSIT),
      });
      return tx.wait();
    },
    [writeContract]
  );

  const deregisterAgent = useCallback(
    async (agentAddress: string) => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = writeContract();
      const tx = await contract.deregisterAgent(agentAddress);
      return tx.wait();
    },
    [writeContract]
  );

  const grantPermission = useCallback(
    async (agentAddress: string, domain: string, scope: string) => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = writeContract();
      const tx = await contract.grantPermission(agentAddress, domain, scope);
      return tx.wait();
    },
    [writeContract]
  );

  const batchGrantPermissions = useCallback(
    async (agentAddress: string, domain: string, scopes: string[]) => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      if (scopes.length === 0) throw new Error("Scope list cannot be empty.");
      const contract = writeContract();
      const tx = await contract.batchGrantPermissions(agentAddress, domain, scopes);
      return tx.wait();
    },
    [writeContract]
  );

  const revokePermission = useCallback(
    async (agentAddress: string, domain: string, scope: string) => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = writeContract();
      const tx = await contract.revokePermission(agentAddress, domain, scope);
      return tx.wait();
    },
    [writeContract]
  );

  // ── Read calls ─────────────────────────────────────────────────────────────

  const getDomainsForAgent = useCallback(
    async (agentAddress: string): Promise<string[]> => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = readContract();
      return contract.getDomainsForAgent(agentAddress) as Promise<string[]>;
    },
    [readContract]
  );

  const getScopesForDomain = useCallback(
    async (agentAddress: string, domain: string): Promise<string[]> => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = readContract();
      return contract.getScopesForDomain(agentAddress, domain) as Promise<string[]>;
    },
    [readContract]
  );

  const getAgentOwner = useCallback(
    async (agentAddress: string): Promise<string> => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = readContract();
      return contract.agentOwner(agentAddress) as Promise<string>;
    },
    [readContract]
  );

  const getAgentDeposit = useCallback(
    async (agentAddress: string): Promise<bigint> => {
      if (!isAddress(agentAddress)) throw new Error("Invalid agent address.");
      const contract = readContract();
      return contract.agentDeposit(agentAddress) as Promise<bigint>;
    },
    [readContract]
  );

  const getAgentsForOwner = useCallback(
    async (ownerAddress: string): Promise<string[]> => {
      if (!isAddress(ownerAddress)) throw new Error("Invalid owner address.");
      const contract = readContract();
      const result = await contract.getAgentsForOwner(ownerAddress);
      return [...(result as string[])];
    },
    [readContract]
  );

  const isDomainRegistered = useCallback(
    async (domain: string): Promise<boolean> => {
      if (!domain.trim()) throw new Error("Domain cannot be empty.");
      const contract = readContract();
      return contract.isDomainRegistered(domain) as Promise<boolean>;
    },
    [readContract]
  );

  const getDomainPermissions = useCallback(
    async (domain: string): Promise<string[]> => {
      if (!domain.trim()) throw new Error("Domain cannot be empty.");
      const contract = readContract();
      const result = await contract.getDomainPermissions(domain);
      return [...(result as string[])];
    },
    [readContract]
  );

  const getRegisteredDomains = useCallback(async (): Promise<string[]> => {
    const contract = readContract();
    const result = await contract.getRegisteredDomains();
    return [...(result as string[])];
  }, [readContract]);

  const registerDomain = useCallback(
    async (domain: string, permissions: string[]) => {
      if (!domain.trim()) throw new Error("Domain cannot be empty.");
      if (permissions.length === 0) throw new Error("You must declare at least one permission scope for this domain.");
      const contract = writeContract();
      const tx = await contract.registerDomain(domain, permissions);
      return tx.wait();
    },
    [writeContract]
  );

  return {
    registerAgent,
    deregisterAgent,
    grantPermission,
    batchGrantPermissions,
    revokePermission,
    getDomainsForAgent,
    getScopesForDomain,
    getAgentOwner,
    getAgentDeposit,
    getAgentsForOwner,
    isDomainRegistered,
    getDomainPermissions,
    getRegisteredDomains,
    registerDomain,
  };
}
