import { useState } from "react";
import { decodeContractError } from "../hooks/useContract";
import { REGISTRATION_DEPOSIT } from "../constants/network";

type TxStatus = "idle" | "pending" | "success" | "error";

type Props = {
  disabled: boolean;
  registerAgent: (agentAddress: string) => Promise<unknown>;
};

export function RegisterAgent({ disabled, registerAgent }: Props) {
  const [agentAddress, setAgentAddress] = useState("");
  const [status, setStatus] = useState<TxStatus>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("pending");
    setTxHash(null);
    setErrorMsg(null);

    try {
      const receipt = await registerAgent(agentAddress.trim());
      const r = receipt as { hash?: string };
      setTxHash(r?.hash ?? null);
      setStatus("success");
      setAgentAddress("");
    } catch (err) {
      setErrorMsg(decodeContractError(err));
      setStatus("error");
    }
  };

  return (
    <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 space-y-4 transition-opacity ${disabled ? "opacity-40 pointer-events-none" : ""}`}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Register AI Agent</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Registers an agent on-chain. Requires a <span className="font-mono font-medium">{REGISTRATION_DEPOSIT} AVAX</span> anti-spam deposit.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            AI Agent Public Address
          </label>
          <input
            type="text"
            value={agentAddress}
            onChange={(e) => setAgentAddress(e.target.value)}
            placeholder="0x..."
            required
            className="w-full font-mono text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={status === "pending"}
          className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
        >
          {status === "pending" ? "Confirming transaction…" : `Register Agent (${REGISTRATION_DEPOSIT} AVAX)`}
        </button>
      </form>

      {status === "success" && (
        <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <p className="text-sm text-green-700 dark:text-green-400 font-medium">Agent registered successfully!</p>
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

      {status === "error" && errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-400">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
