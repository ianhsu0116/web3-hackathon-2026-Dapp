import { useState, useEffect, useCallback } from "react";
import { useWallet } from "./hooks/useWallet";
import { useContract } from "./hooks/useContract";
import { WalletConnect } from "./components/WalletConnect";
import { RegisterAgent } from "./components/RegisterAgent";
import { GrantPermission } from "./components/GrantPermission";
import { Dashboard } from "./components/Dashboard";

export default function App() {
  const wallet = useWallet();
  const contract = useContract({ signer: wallet.signer, provider: wallet.provider });

  const [registeredAgents, setRegisteredAgents] = useState<string[]>([]);

  // refreshAgents is stable as long as wallet state and contract reference don't change.
  // useEffect depends on this callback directly so it always calls the latest version.
  const refreshAgents = useCallback(async () => {
    if (!wallet.account || !wallet.isConnected) return;
    try {
      const agents = await contract.getAgentsForOwner(wallet.account);
      setRegisteredAgents(agents);
    } catch {
      // Non-fatal — agent list stays as-is
    }
  }, [wallet.account, wallet.isConnected, contract.getAgentsForOwner]);

  // Depend on refreshAgents itself so the effect always fires with the current closure,
  // fixing the stale-closure bug where isConnected was false at capture time.
  useEffect(() => {
    refreshAgents();
  }, [refreshAgents]);

  const handleRegisterAgent = useCallback(
    async (agentAddress: string) => {
      const receipt = await contract.registerAgent(agentAddress);
      await refreshAgents();
      return receipt;
    },
    [contract.registerAgent, refreshAgents]
  );

  const featureDisabled = !wallet.isConnected;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold leading-tight text-gray-900 dark:text-gray-100">
              Agent-Gateway Protocol
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Avalanche Fuji Testnet</p>
          </div>
          <WalletConnect
            account={wallet.account}
            isConnected={wallet.isConnected}
            isCorrectNetwork={wallet.isCorrectNetwork}
            isConnecting={wallet.isConnecting}
            connect={wallet.connect}
            error={wallet.error}
          />
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Connection gate banner */}
        {!wallet.isConnected && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 text-center">
            <p className="text-sm text-amber-800 dark:text-amber-400 font-medium">
              Connect your wallet to use the features below.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column */}
          <div className="space-y-6">
            <RegisterAgent
              disabled={featureDisabled}
              registerAgent={handleRegisterAgent}
            />

            <GrantPermission
              disabled={featureDisabled}
              registeredAgents={registeredAgents}
              grantPermission={contract.grantPermission}
              batchGrantPermissions={contract.batchGrantPermissions}
              isDomainRegistered={contract.isDomainRegistered}
              getScopesForDomain={contract.getScopesForDomain}
            />
          </div>

          {/* Right column */}
          <Dashboard
            disabled={featureDisabled}
            account={wallet.account}
            registeredAgents={registeredAgents}
            onRefreshAgents={refreshAgents}
            getDomainsForAgent={contract.getDomainsForAgent}
            getScopesForDomain={contract.getScopesForDomain}
            getAgentOwner={contract.getAgentOwner}
            getAgentDeposit={contract.getAgentDeposit}
            deregisterAgent={contract.deregisterAgent}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 mt-12 py-4 text-center">
        <p className="text-xs text-gray-400 dark:text-gray-600">
          Agent-Gateway Protocol POC — UoA Web3 2026 Team 5
        </p>
      </footer>
    </div>
  );
}
