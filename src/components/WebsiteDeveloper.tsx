import { useState, useRef, useEffect, useCallback } from "react";
import { decodeContractError } from "../hooks/useContract";

type RegisterStatus = "idle" | "pending" | "success" | "error";
type CheckStatus = "idle" | "checking" | "registered" | "unregistered" | "error";
type DomainsLoadStatus = "idle" | "loading" | "done" | "error";

type DomainEntry = { domain: string; permissions: string[] };

type Props = {
  disabled: boolean;
  registerDomain: (domain: string, permissions: string[]) => Promise<unknown>;
  isDomainRegistered: (domain: string) => Promise<boolean>;
  getDomainPermissions: (domain: string) => Promise<string[]>;
  getRegisteredDomains: () => Promise<string[]>;
};

export function WebsiteDeveloper({
  disabled,
  registerDomain,
  isDomainRegistered,
  getDomainPermissions,
  getRegisteredDomains,
}: Props) {
  // Panel A — Register Domain
  const [regDomain, setRegDomain] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [permInput, setPermInput] = useState("");
  const [regStatus, setRegStatus] = useState<RegisterStatus>("idle");
  const [regTxHash, setRegTxHash] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  const permInputRef = useRef<HTMLInputElement>(null);

  // Panel B — Verify Domain
  const [checkDomain, setCheckDomain] = useState("");
  const [checkStatus, setCheckStatus] = useState<CheckStatus>("idle");
  const [checkedPermissions, setCheckedPermissions] = useState<string[]>([]);
  const [checkError, setCheckError] = useState<string | null>(null);

  // Panel C — All Registered Domains
  const [domainList, setDomainList] = useState<DomainEntry[]>([]);
  const [domainsStatus, setDomainsStatus] = useState<DomainsLoadStatus>("idle");
  const [domainsError, setDomainsError] = useState<string | null>(null);

  // ── Permission tag helpers ──────────────────────────────────────────────

  const addPermission = () => {
    const val = permInput.trim().toUpperCase();
    if (!val || permissions.includes(val)) {
      setPermInput("");
      return;
    }
    setPermissions((prev) => [...prev, val]);
    setPermInput("");
    permInputRef.current?.focus();
  };

  const removePermission = (perm: string) => {
    setPermissions((prev) => prev.filter((p) => p !== perm));
  };

  const handlePermInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addPermission();
    } else if (e.key === "Backspace" && permInput === "" && permissions.length > 0) {
      setPermissions((prev) => prev.slice(0, -1));
    }
  };

  // ── Register ────────────────────────────────────────────────────────────

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (permissions.length === 0) return;
    setRegStatus("pending");
    setRegTxHash(null);
    setRegError(null);

    try {
      const receipt = await registerDomain(regDomain.trim(), permissions);
      const r = receipt as { hash?: string };
      setRegTxHash(r?.hash ?? null);
      setRegStatus("success");
      setRegDomain("");
      setPermissions([]);
      // Refresh the domain list after successful registration
      loadDomains();
    } catch (err) {
      setRegError(decodeContractError(err));
      setRegStatus("error");
    }
  };

  // ── Check ───────────────────────────────────────────────────────────────

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckStatus("checking");
    setCheckError(null);
    setCheckedPermissions([]);

    try {
      const registered = await isDomainRegistered(checkDomain.trim());
      if (registered) {
        const perms = await getDomainPermissions(checkDomain.trim());
        setCheckedPermissions(perms);
        setCheckStatus("registered");
      } else {
        setCheckStatus("unregistered");
      }
    } catch (err) {
      setCheckError(decodeContractError(err));
      setCheckStatus("error");
    }
  };

  // ── All Domains ─────────────────────────────────────────────────────────

  const loadDomains = useCallback(async () => {
    setDomainsStatus("loading");
    setDomainsError(null);
    try {
      const domains = await getRegisteredDomains();
      const entries = await Promise.all(
        domains.map(async (d) => {
          try {
            const perms = await getDomainPermissions(d);
            return { domain: d, permissions: perms };
          } catch {
            return { domain: d, permissions: [] };
          }
        })
      );
      setDomainList(entries);
      setDomainsStatus("done");
    } catch (err) {
      setDomainsError(decodeContractError(err));
      setDomainsStatus("error");
    }
  }, [getRegisteredDomains, getDomainPermissions]);

  useEffect(() => {
    if (!disabled) {
      loadDomains();
    }
  }, [disabled, loadDomains]);

  const canRegister = !!regDomain.trim() && permissions.length > 0 && regStatus !== "pending";

  return (
    <div className={`space-y-6 transition-opacity ${disabled ? "opacity-40 pointer-events-none" : ""}`}>

      {/* ── Panel A: Register Domain ──────────────────────────────────────── */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Register Your Domain</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Register your website on-chain and declare the permission scopes AI agents are allowed to use on it.
            This is a one-time transaction per domain.
          </p>
        </div>

        <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">
          <p className="text-xs text-indigo-700 dark:text-indigo-400">
            Use the exact string your site identifies as — e.g.{" "}
            <code className="bg-indigo-100 dark:bg-indigo-900/40 px-1 rounded">bookme.com</code> or{" "}
            <code className="bg-indigo-100 dark:bg-indigo-900/40 px-1 rounded">localhost:3000</code> for local testing.
            The domain string is hashed on-chain, so casing must match what your middleware uses.
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Domain field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Domain
            </label>
            <input
              type="text"
              value={regDomain}
              onChange={(e) => {
                setRegDomain(e.target.value);
                setRegStatus("idle");
                setRegError(null);
              }}
              placeholder="bookme.com"
              required
              className="w-full text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Permissions tag input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Supported Permissions
              <span className="ml-1 text-xs font-normal text-gray-400 dark:text-gray-500">(at least one required)</span>
            </label>

            <div
              className="flex flex-wrap gap-1.5 min-h-[42px] px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 cursor-text"
              onClick={() => permInputRef.current?.focus()}
            >
              {permissions.map((perm) => (
                <span
                  key={perm}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium font-mono bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300"
                >
                  {perm}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removePermission(perm); }}
                    className="hover:text-indigo-600 dark:hover:text-indigo-200 leading-none"
                    aria-label={`Remove ${perm}`}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                ref={permInputRef}
                type="text"
                value={permInput}
                onChange={(e) => setPermInput(e.target.value)}
                onKeyDown={handlePermInputKeyDown}
                placeholder={permissions.length === 0 ? "e.g. READ — type and press Enter" : "Add more…"}
                className="flex-1 min-w-[160px] text-sm bg-transparent outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 py-0.5"
              />
            </div>

            <div className="flex justify-end mt-1.5">
              <button
                type="button"
                onClick={addPermission}
                disabled={!permInput.trim()}
                className="text-xs px-2.5 py-1 bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 font-medium rounded-md disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                + Add
              </button>
            </div>

            {permissions.length > 0 && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                {permissions.length} scope{permissions.length > 1 ? "s" : ""} declared.
                Human owners will be able to grant any of these to their AI agents.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!canRegister}
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
          >
            {regStatus === "pending" ? "Confirming transaction…" : "Register Domain"}
          </button>
        </form>

        {regStatus === "success" && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <p className="text-sm text-green-700 dark:text-green-400 font-medium">
              Domain registered successfully!
            </p>
            <p className="text-xs text-green-600 dark:text-green-500 mt-0.5">
              Human owners can now grant AI agent permissions for your domain in the AI Agent Owner tab.
            </p>
            {regTxHash && (
              <a
                href={`https://testnet.snowtrace.io/tx/${regTxHash}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-green-600 dark:text-green-500 underline break-all mt-1 block"
              >
                View on Snowtrace: {regTxHash}
              </a>
            )}
          </div>
        )}

        {regStatus === "error" && regError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400">{regError}</p>
          </div>
        )}
      </div>

      {/* ── Panel B: Verify Domain ────────────────────────────────────────── */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Verify Domain Registration</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Check whether any domain is currently registered in the Agent-Gateway Protocol.
          </p>
        </div>

        <form onSubmit={handleCheck} className="flex gap-2">
          <input
            type="text"
            value={checkDomain}
            onChange={(e) => {
              setCheckDomain(e.target.value);
              setCheckStatus("idle");
              setCheckError(null);
              setCheckedPermissions([]);
            }}
            placeholder="bookme.com"
            required
            className="flex-1 text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={checkStatus === "checking" || !checkDomain.trim()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            {checkStatus === "checking" ? "Checking…" : "Check"}
          </button>
        </form>

        {checkStatus === "registered" && (
          <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 space-y-2">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400 shrink-0 mt-0.5">
                Registered
              </span>
              <p className="text-sm text-green-700 dark:text-green-400">
                This domain is active in the protocol. Human owners can grant AI agent permissions for it.
              </p>
            </div>
            {checkedPermissions.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                <span className="text-xs text-green-600 dark:text-green-500 mr-1 self-center">Declared scopes:</span>
                {checkedPermissions.map((p) => (
                  <span key={p} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium font-mono bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {checkStatus === "unregistered" && (
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 flex items-start gap-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400 shrink-0 mt-0.5">
              Not registered
            </span>
            <p className="text-sm text-amber-700 dark:text-amber-400">
              This domain has not opted in yet. The website operator must register it first.
            </p>
          </div>
        )}

        {checkStatus === "error" && checkError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400">{checkError}</p>
          </div>
        )}
      </div>

      {/* ── Panel C: All Registered Domains ──────────────────────────────── */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Registered Domains</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              All domains currently registered in the Agent-Gateway Protocol.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDomains}
            disabled={domainsStatus === "loading"}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <svg
              className={`w-3.5 h-3.5 ${domainsStatus === "loading" ? "animate-spin" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {domainsStatus === "loading" ? "Loading…" : "Refresh"}
          </button>
        </div>

        {domainsStatus === "loading" && domainList.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-sm text-gray-400 dark:text-gray-500">Loading domains…</p>
          </div>
        )}

        {domainsStatus === "error" && domainsError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-400">{domainsError}</p>
          </div>
        )}

        {domainsStatus === "done" && domainList.length === 0 && (
          <div className="py-8 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-400 dark:text-gray-500">No domains registered yet.</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Use the form above to register the first one.</p>
          </div>
        )}

        {domainList.length > 0 && (
          <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            {domainList.map((entry) => (
              <div key={entry.domain} className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <span className="font-mono text-sm font-medium text-gray-800 dark:text-gray-200 min-w-0 truncate flex-1">
                  {entry.domain}
                </span>
                <div className="flex flex-wrap gap-1 shrink-0">
                  {entry.permissions.length > 0 ? (
                    entry.permissions.map((p) => (
                      <span
                        key={p}
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium font-mono bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300"
                      >
                        {p}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500 italic">no permissions</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
