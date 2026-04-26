# Product Requirements Document (PRD): Agent-Gateway Protocol DApp (POC Version)

## 1. Project Overview
This is a Proof of Concept (POC) DApp for the "Agent-Gateway Protocol". The protocol allows human users to register their local AI agents on the Avalanche C-Chain and cryptographically delegate specific permissions (Scopes) to them for specific websites (Domains). 

**Goal:** Build a minimal Web UI that allows a human user (Owner) to interact with the deployed `AgentGateway.sol` smart contract to complete the core lifecycle: Register -> Grant Permission -> View Status -> Deregister. 
**Constraint:** UI aesthetics are entirely secondary. Focus strictly on functional Web3 interactions and robust smart contract calls.

## 2. Tech Stack (Suggested)
* **Frontend:** React (Vite).
* **Styling:** Tailwind CSS (minimal, just for basic layout).
* **Web3 Integration:** `ethers.js`.
* **Target Network:** Avalanche Fuji Testnet (Chain ID: 43113).

## 3. Core Features (The MVP Checklist)

### Feature 1: Wallet Connection (The "Owner")
* **Requirement:** A connect button to allow the user to connect their Web3 wallet (e.g., MetaMask, Core Wallet).
* **Action:** Display the connected wallet address. This address acts as the `Owner` in the protocol.
* **Blocker:** Features 2, 3, and 4 must be disabled if no wallet is connected.

### Feature 2: Register AI Agent
* **UI Elements:**
    * Input field: `AI Agent Public Address` (0x...).
    * Button: `Register Agent`.
* **Smart Contract Interaction:**
    * Call function: `registerAgent(address agent)`.
    * **CRITICAL:** This transaction MUST include a `msg.value` of exactly `0.01 AVAX` (the anti-spam deposit).
* **Feedback:** Show success/error state upon transaction confirmation.

### Feature 3: Grant Permission (Delegation)
* **UI Elements:**
    * Input field: `Agent Address` (0x...)
    * Input field: `Domain` (e.g., `api.trademe.co.nz`).
    * Input field or Dropdown: `Scope` (e.g., `READ`, `CART`, `PURCHASE`).
    * Button: `Grant Permission`.
* **Smart Contract Interaction:**
    * Call function: `grantPermission(address agent, string domain, string scope)` OR `batchGrantPermissions` if using multiple scopes.
* **Feedback:** Show transaction confirmation status.

### Feature 4: Read State & Deregister (Dashboard)
* **Requirement:** A simple view to verify that the on-chain data was written correctly, and a way to reverse it to reclaim the deposit.
* **UI Elements & Flow (Read):**
    * Input field: `Agent Address` to query.
    * Button: `Fetch Agent Data`.
    * **Smart Contract Interaction:** Call `getDomainsForAgent(address)` to get a list of domains. For each domain, call `getScopesForDomain(address, domain)` to get the scopes.
    * **Display:** Render a simple text list or table showing `Domain -> [Scope1, Scope2]`.
* **UI Elements & Flow (Deregister):**
    * Button: `Deregister Agent & Reclaim Deposit`.
    * **Smart Contract Interaction:** Call `deregisterAgent(address agent)`.
    * **Feedback:** Show transaction success message and refresh the dashboard (which should now be empty).

## 4. Smart Contract ABI Reference
*(Note to AI Developer: Assume the standard ABI for the following functions based on the spec)*
* `function registerAgent(address agent) external payable;`
* `function deregisterAgent(address agent) external;`
* `function grantPermission(address agent, string calldata domain, string calldata scope) external;`
* `function getDomainsForAgent(address agent) external view returns (string[] memory);`
* `function getScopesForDomain(address agent, string calldata domain) external view returns (string[] memory);`

## 5. Success Criteria for POC
1. User can successfully connect wallet.
2. User can send a transaction to register an agent address with exactly 0.01 AVAX.
3. User can send a transaction to bind a string Domain and string Scope to that agent.
4. User can retrieve and display the registered Domain and Scopes from the blockchain.
5. User can deregister the agent and visually confirm the state is cleared.