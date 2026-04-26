import { useState, useCallback } from "react";
import { formatEther } from "ethers";
import { decodeContractError } from "../hooks/useContract";

type DomainPermission = {
  domain: string;
  scopes: string[];
};

type AgentInfo = {
  owner: string;
  depositWei: bigint;
  permissions: DomainPermission[];
};

type FetchStatus = "idle" | "loading" | "loaded" | "error";
type DeregisterStatus = "idle" | "pending" | "success" | "error";

function truncateAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

type Props = {
  disabled: boolean;
  account: string | null;
  registeredAgents: string[];
  onRefreshAgents: () => Promise<void>;
  getDomainsForAgent: (agent: string) => Promise<string[]>;
  getScopesForDomain: (agent: string, domain: string) => Promise<string[]>;
  getAgentOwner: (agent: string) => Promise<string>;
  getAgentDeposit: (agent: string) => Promise<bigint>;
  deregisterAgent: (agent: string) => Promise<unknown>;
};

export function Dashboard({
  disabled,
  account,
  registeredAgents,
  onRefreshAgents,
  getDomainsForAgent,
  getScopesForDomain,
  getAgentOwner,
  getAgentDeposit,
  deregisterAgent,
}: Props) {
  const [queryAddress, setQueryAddress] = useState("");
  const [fetchStatus, setFetchStatus] = useState<FetchStatus>("idle");
  const [agentInfo, setAgentInfo] = useState<AgentInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);

  const [deregStatus, setDeregStatus] = useState<DeregisterStatus>("idle");
  const [deregTxHash, setDeregTxHash] = useState<string | null>(null);
  const [deregError, setDeregError] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchAgentData = useCallback(async (addr: string) => {
    setFetchStatus("loading");
    setAgentInfo(null);
    setFetchError(null);
    setDeregStatus("idle");
    setDeregTxHash(null);
    setDeregError(null);
    setActiveAgent(addr);

    try {
      const [owner, depositWei, domains] = await Promise.all([
        getAgentOwner(addr),
        getAgentDeposit(addr),
        getDomainsForAgent(addr),
      ]);

      const permissions: DomainPermission[] = await Promise.all(
        domains.map(async (domain) => {
          const scopes = await getScopesForDomain(addr, domain);
          return { domain, scopes };
        })
      );

      setAgentInfo({ owner, depositWei, permissions });
      setFetchStatus("loaded");
    } catch (err) {
      setFetchError(decodeContractError(err));
      setFetchStatus("error");
    }
  }, [getAgentOwner, getAgentDeposit, getDomainsForAgent, getScopesForDomain]);

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryAddress.trim()) return;
    await fetchAgentData(queryAddress.trim());
  };

  const handlePillClick = (addr: string) => {
    setQueryAddress(addr);
    fetchAgentData(addr);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshAgents();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeregister = async () => {
    if (!agentInfo || !activeAgent) return;
    setDeregStatus("pending");
    setDeregTxHash(null);
    setDeregError(null);

    try {
      const receipt = await deregisterAgent(activeAgent);
      const r = receipt as { hash?: string };
      setDeregTxHash(r?.hash ?? null);
      setDeregStatus("success");
      setAgentInfo(null);
      // Refresh the owned agents list in the parent
      await onRefreshAgents();
    } catch (err) {
      setDeregError(decodeContractError(err));
      setDeregStatus("idle");
    }
  };

  const isOwner =
    agentInfo &&
    account &&
    agentInfo.owner.toLowerCase() === account.toLowerCase();

  const isRegistered =
    agentInfo && agentInfo.owner !== "0x0000000000000000000000000000000000000000";

  return (
    <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-5 transition-opacity ${disabled ? "opacity-40 pointer-events-none" : ""}`}>

      {/* ── Panel 1: My Agents ───────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">My Agents</h2>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isRefreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {registeredAgents.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500 italic">
            No agents registered yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {registeredAgents.map((addr) => (
              <button
                key={addr}
                onClick={() => handlePillClick(addr)}
                title={addr}
                className={`font-mono text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  activeAgent === addr
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                }`}
              >
                {truncateAddress(addr)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Divider ──────────────────────────────────────────────────────── */}
      <div className="border-t border-gray-200 dark:border-gray-700" />

      {/* ── Panel 2: Agent Details ───────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Agent Details</h3>
        <p className="text-xs text-gray-400 dark:text-gray-500 -mt-3">
          Click an agent above, or enter any address to look up.
        </p>

        <form onSubmit={handleFetch} className="flex gap-2">
          <input
            type="text"
            value={queryAddress}
            onChange={(e) => setQueryAddress(e.target.value)}
            placeholder="Agent address (0x...)"
            required
            className="flex-1 font-mono text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={fetchStatus === "loading"}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {fetchStatus === "loading" ? "Fetching…" : "Fetch"}
          </button>
        </form>

        {fetchStatus === "error" && fetchError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400">{fetchError}</p>
          </div>
        )}

        {fetchStatus === "loaded" && agentInfo && (
          <div className="space-y-4">
            {/* Agent metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Owner</p>
                <p className="font-mono text-gray-900 dark:text-gray-100 break-all text-xs">
                  {isRegistered ? agentInfo.owner : "Not registered"}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Deposit</p>
                <p className="font-mono text-gray-900 dark:text-gray-100">
                  {isRegistered ? `${formatEther(agentInfo.depositWei)} AVAX` : "—"}
                </p>
              </div>
            </div>

            {/* Permissions table */}
            {isRegistered && agentInfo.permissions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-400 font-medium">Domain</th>
                      <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-400 font-medium">Scopes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agentInfo.permissions.map(({ domain, scopes }) => (
                      <tr key={domain} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-2 px-3 font-mono text-xs text-gray-900 dark:text-gray-100">{domain}</td>
                        <td className="py-2 px-3">
                          <div className="flex flex-wrap gap-1">
                            {scopes.map((scope) => (
                              <span
                                key={scope}
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                              >
                                {scope}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : isRegistered ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No permissions granted yet.</p>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">This agent is not registered.</p>
            )}

            {/* Ownership badge */}
            {isRegistered && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    isOwner
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                  }`}
                >
                  {isOwner ? "You are the owner" : "You are not the owner"}
                </span>
              </div>
            )}

            {/* Deregister */}
            {isRegistered && isOwner && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                <button
                  onClick={handleDeregister}
                  disabled={deregStatus === "pending"}
                  className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {deregStatus === "pending"
                    ? "Deregistering…"
                    : "Deregister Agent & Reclaim Deposit"}
                </button>
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                  This will clear all permissions and refund your deposit.
                </p>
              </div>
            )}

            {deregStatus === "success" && (
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <p className="text-sm text-green-700 dark:text-green-400 font-medium">
                  Agent deregistered. Deposit refunded to your wallet.
                </p>
                {deregTxHash && (
                  <a
                    href={`https://testnet.snowtrace.io/tx/${deregTxHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-green-600 dark:text-green-500 underline break-all"
                  >
                    View on Snowtrace: {deregTxHash}
                  </a>
                )}
              </div>
            )}

            {deregStatus !== "success" && deregError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-700 dark:text-red-400">{deregError}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
