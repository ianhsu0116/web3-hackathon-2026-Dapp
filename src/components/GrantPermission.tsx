import { useState } from "react";
import { decodeContractError } from "../hooks/useContract";

type TxStatus = "idle" | "pending" | "success" | "error";
type DomainCheckStatus = "idle" | "checking" | "registered" | "unregistered" | "error";

function truncateAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

type Props = {
  disabled: boolean;
  registeredAgents: string[];
  grantPermission: (agent: string, domain: string, scope: string) => Promise<unknown>;
  batchGrantPermissions: (agent: string, domain: string, scopes: string[]) => Promise<unknown>;
  isDomainRegistered: (domain: string) => Promise<boolean>;
  getScopesForDomain: (agent: string, domain: string) => Promise<string[]>;
  getDomainPermissions: (domain: string) => Promise<string[]>;
};

export function GrantPermission({
  disabled,
  registeredAgents,
  grantPermission,
  batchGrantPermissions,
  isDomainRegistered,
  getScopesForDomain,
  getDomainPermissions,
}: Props) {
  // Step 1 — Agent selection
  const [selectedAgent, setSelectedAgent] = useState("");

  // Step 2 — Domain check
  const [domain, setDomain] = useState("");
  const [domainCheckStatus, setDomainCheckStatus] = useState<DomainCheckStatus>("idle");
  const [domainCheckError, setDomainCheckError] = useState<string | null>(null);
  const [domainPermissions, setDomainPermissions] = useState<string[]>([]);
  const [alreadyGrantedScopes, setAlreadyGrantedScopes] = useState<string[]>([]);

  // Step 3 — Scope selection
  const [selectedScopes, setSelectedScopes] = useState<Set<string>>(new Set());

  // Submission
  const [txStatus, setTxStatus] = useState<TxStatus>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  const resetDomainCheck = () => {
    setDomainCheckStatus("idle");
    setDomainCheckError(null);
    setDomainPermissions([]);
    setAlreadyGrantedScopes([]);
    setSelectedScopes(new Set());
  };

  const handleDomainChange = (value: string) => {
    setDomain(value);
    resetDomainCheck();
  };

  const handleAgentChange = (value: string) => {
    setSelectedAgent(value);
    resetDomainCheck();
  };

  const handleCheckDomain = async () => {
    if (!selectedAgent || !domain.trim()) return;
    setDomainCheckStatus("checking");
    setDomainCheckError(null);
    setDomainPermissions([]);
    setAlreadyGrantedScopes([]);
    setSelectedScopes(new Set());

    try {
      const [registered, existingScopes] = await Promise.all([
        isDomainRegistered(domain.trim()),
        getScopesForDomain(selectedAgent, domain.trim()),
      ]);

      if (!registered) {
        setDomainCheckStatus("unregistered");
        return;
      }

      const perms = await getDomainPermissions(domain.trim());
      setDomainPermissions(perms);
      setAlreadyGrantedScopes([...existingScopes]);
      setDomainCheckStatus("registered");
    } catch (err) {
      setDomainCheckError(decodeContractError(err));
      setDomainCheckStatus("error");
    }
  };

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) => {
      const next = new Set(prev);
      if (next.has(scope)) {
        next.delete(scope);
      } else {
        next.add(scope);
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const scopes = [...selectedScopes];
    if (scopes.length === 0) return;

    setTxStatus("pending");
    setTxHash(null);
    setTxError(null);

    try {
      let receipt: unknown;
      if (scopes.length === 1) {
        receipt = await grantPermission(selectedAgent, domain.trim(), scopes[0]);
      } else {
        receipt = await batchGrantPermissions(selectedAgent, domain.trim(), scopes);
      }
      const r = receipt as { hash?: string };
      setTxHash(r?.hash ?? null);
      setTxStatus("success");
      // Refresh already-granted scopes to reflect the new state
      const fresh = await getScopesForDomain(selectedAgent, domain.trim());
      setAlreadyGrantedScopes([...fresh]);
      setSelectedScopes(new Set());
    } catch (err) {
      setTxError(decodeContractError(err));
      setTxStatus("error");
    }
  };

  const canCheckDomain = !!selectedAgent && domain.trim().length > 0;
  const domainVerified = domainCheckStatus === "registered";
  const availableScopes = domainPermissions.filter((s) => !alreadyGrantedScopes.includes(s));
  const canGrant = domainVerified && selectedScopes.size > 0 && txStatus !== "pending";

  return (
    <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-5 transition-opacity ${disabled ? "opacity-40 pointer-events-none" : ""}`}>
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Grant Permission</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Delegate scopes to an agent for a registered domain. Complete all three steps.
        </p>
      </div>

      {/* ── Step 1: Agent ─────────────────────────────────────────────────── */}
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 text-xs font-bold mr-1.5">1</span>
          Select Agent
        </label>
        {registeredAgents.length === 0 ? (
          <div className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-400 dark:text-gray-500 italic">
            No registered agents — register one first.
          </div>
        ) : (
          <select
            value={selectedAgent}
            onChange={(e) => handleAgentChange(e.target.value)}
            className="w-full font-mono text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">— Choose an agent —</option>
            {registeredAgents.map((addr) => (
              <option key={addr} value={addr}>
                {truncateAddress(addr)} ({addr})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* ── Step 2: Domain check ──────────────────────────────────────────── */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 text-xs font-bold mr-1.5">2</span>
          Check Domain
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={domain}
            onChange={(e) => handleDomainChange(e.target.value)}
            placeholder="bookme.com"
            className="flex-1 text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            onClick={handleCheckDomain}
            disabled={!canCheckDomain || domainCheckStatus === "checking"}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {domainCheckStatus === "checking" ? "Checking…" : "Check Domain"}
          </button>
        </div>

        {domainCheckStatus === "registered" && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 space-y-1.5">
            <p className="text-sm text-green-700 dark:text-green-400 font-medium">Domain verified — registered in the protocol.</p>
            {alreadyGrantedScopes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <span className="text-xs text-green-600 dark:text-green-500 mr-1 self-center">Already granted:</span>
                {alreadyGrantedScopes.map((s) => (
                  <span key={s} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {domainCheckStatus === "unregistered" && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400 font-medium">
              Domain not registered. The website operator must register it first (Website Developer tab).
            </p>
          </div>
        )}

        {domainCheckStatus === "error" && domainCheckError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400">{domainCheckError}</p>
          </div>
        )}
      </div>

      {/* ── Step 3: Scope selection ───────────────────────────────────────── */}
      {domainVerified && (
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 text-xs font-bold mr-1.5">3</span>
            Select Scopes to Grant
          </label>

          {domainPermissions.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500 italic">
              This domain has no declared permissions on-chain.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {domainPermissions.map((scope) => {
                const alreadyGranted = alreadyGrantedScopes.includes(scope);
                const isSelected = selectedScopes.has(scope);
                return (
                  <label
                    key={scope}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors select-none ${
                      alreadyGranted
                        ? "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 opacity-50 cursor-not-allowed"
                        : isSelected
                        ? "border-indigo-400 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30"
                        : "border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-gray-900"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={alreadyGranted || isSelected}
                      disabled={alreadyGranted}
                      onChange={() => !alreadyGranted && toggleScope(scope)}
                      className="accent-indigo-600"
                    />
                    <span className="text-sm font-mono font-medium text-gray-800 dark:text-gray-200">
                      {scope}
                    </span>
                    {alreadyGranted && (
                      <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">granted</span>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          {availableScopes.length === 0 && domainPermissions.length > 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 italic">
              All available scopes have already been granted to this agent for this domain.
            </p>
          )}

          {availableScopes.length > 0 && (
            <>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {selectedScopes.size === 0
                  ? "Select at least one scope."
                  : selectedScopes.size === 1
                  ? "Will use grantPermission (1 scope)."
                  : `Will use batchGrantPermissions (${selectedScopes.size} scopes).`}
              </p>

              <button
                type="submit"
                disabled={!canGrant}
                className="w-full py-2 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                {txStatus === "pending" ? "Confirming transaction…" : "Grant Permission"}
              </button>
            </>
          )}

          {txStatus === "success" && (
            <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
              <p className="text-sm text-green-700 dark:text-green-400 font-medium">Permission granted successfully!</p>
              {txHash && (
                <a
                  href={`https://testnet.snowtrace.io/tx/${txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-green-600 dark:text-green-500 underline break-all"
                >
                  View on Snowtrace: {txHash}
                </a>
              )}
            </div>
          )}

          {txStatus === "error" && txError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-400">{txError}</p>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
