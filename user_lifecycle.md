# Agent-Gateway Protocol — User Lifecycle

## Overview

The protocol involves two distinct actors and three on-chain object types.

```
Actors
  Website Operator  — registers their domain to opt in to the protocol
  Human Owner       — registers AI agents and delegates permissions to them

On-chain objects
  Domain   — a website that has opted in (e.g. "bookme.com")
  Agent    — a local AI process identified by its public address
  Scope    — a named permission level (e.g. READ, CART, PURCHASE)

Permission model
  Owner → Agent → Domain → Scope[]
```

When the npm middleware on a website receives an AI request, it calls `hasPermission(agent, domain, scope)` on the contract. The call returns `true` only if the human owner explicitly granted that scope to that agent for that domain.

---

## Actor A: Website Operator

A website operator must register their domain **once** before any human owner can delegate AI agent permissions to it. This is a one-time, no-deposit transaction.

### Step A-1: Connect Wallet

Open the DApp and click **Connect Wallet** in the header. Approve the connection in MetaMask or Core Wallet. The DApp will prompt you to switch to **Avalanche Fuji Testnet** (Chain ID: 43113) if you are on a different network.

Your wallet address becomes the `domainOwner` for any domain you register.

### Step A-2: Register Domain

> This step is currently performed directly via the contract (e.g. Snowtrace's "Write Contract" tab) or via a deploy script. A DApp UI panel for this may be added later.

Call `registerDomain(string domain)` with your domain string:

```
domain: "bookme.com"
```

- No value (AVAX) required.
- Each domain can only be registered once. Attempting to re-register reverts with `DomainAlreadyRegistered`.
- Emits `DomainRegistered(domain, owner)`.

After this transaction confirms, `isDomainRegistered("bookme.com")` returns `true` on-chain, and the Grant Permission flow in the DApp will accept it.

---

## Actor B: Human Owner

### Step B-1: Connect Wallet

Open the DApp and click **Connect Wallet**. The connected address becomes your Owner identity for all subsequent actions. All write actions (Register Agent, Grant Permission, Deregister) are gated — they are visually disabled until the wallet is connected and on the correct network.

---

### Step B-2: Register AI Agent

**Panel:** Register AI Agent (left column)

Your local AI agent has its own key pair. Obtain its public address (0x...) — this is the identity it will use when calling websites.

1. Paste the agent's public address into the **AI Agent Public Address** field.
2. Click **Register Agent (0.01 AVAX)**.
3. Approve the transaction in your wallet. The transaction sends exactly **0.01 AVAX** as an anti-spam deposit.
4. Wait for on-chain confirmation. A success banner with a Snowtrace link appears.

**What happens on-chain:**

```
agentOwner[agent]   = msg.sender        // links agent to your wallet
agentDeposit[agent] = 0.01 AVAX         // held until deregister
registeredAt[agent] = block.timestamp
_ownerAgents[owner] = [..., agent]      // enables getAgentsForOwner()
```

**Event emitted:** `AgentRegistered(agent, owner, deposit)`

**Error cases:**

| Error | Cause |
|---|---|
| `ZeroAddress` | Agent address is the zero address |
| `AlreadyRegistered` | This agent address is already registered |
| `InsufficientDeposit` | Transaction value is less than 0.01 AVAX |

After registration, the agent address appears as a clickable pill in both the **Grant Permission** dropdown and the **My Agents** panel in the Dashboard.

---

### Step B-3: Grant Permission

**Panel:** Grant Permission (left column, below Register Agent)

Permissions are granted per `(agent, domain, scope)` triple. Complete the three steps in order:

#### Step 1 — Select Agent

Choose the registered agent from the dropdown. The dropdown is populated automatically from `getAgentsForOwner(connectedWallet)` and refreshes each time you register a new agent.

#### Step 2 — Check Domain

1. Type the target domain (e.g. `bookme.com`) in the Domain field.
2. Click **Check Domain**.
3. The DApp calls `isDomainRegistered("bookme.com")` on-chain.
   - **Registered** → green banner: "Domain verified". Step 3 unlocks. Any scopes already granted to this agent for this domain are shown as disabled, pre-checked badges.
   - **Not registered** → red banner: "Domain not registered. The website operator must integrate the npm middleware and call `registerDomain()` to opt in." Step 3 stays locked.

Changing the domain text resets the check and re-locks Step 3.

#### Step 3 — Select Scopes

A checkbox grid shows all predefined scopes:

| Scope | Meaning |
|---|---|
| `READ` | Read-only access to public content |
| `CART` | Add or view items in a shopping cart |
| `PURCHASE` | Complete checkout / place orders |
| `WRITE` | Submit forms, post content |
| `DELETE` | Remove data on behalf of the user |

- Already-granted scopes are shown checked and disabled (cannot be re-selected).
- Select one or more new scopes.
- Click **Grant Permission**.

**What happens on-chain (single scope):**

```solidity
grantPermission(agent, "bookme.com", "READ")
// calls _grantSingle internally:
//   allowedScopes[agent]["bookme.com"]["READ"] = true
//   _scopeList[agent]["bookme.com"].push("READ")
//   _agentDomains[agent].push("bookme.com")  // first scope for this domain
```

**What happens on-chain (multiple scopes):**

```solidity
batchGrantPermissions(agent, "bookme.com", ["CART", "PURCHASE"])
// calls _grantSingle for each scope in one transaction
```

**Event emitted:** `PermissionGranted(agent, domain, scope)` — one per scope.

**Error cases:**

| Error | Cause |
|---|---|
| `NotRegistered` | Agent address is not registered |
| `NotAgentOwner` | Connected wallet is not the owner who registered this agent |
| `LimitExceeded` | Agent already has 50 domains, or this domain already has 20 scopes |
| `EmptyScopeArray` | Batch called with empty array (prevented by UI) |

After the transaction confirms, the scope checkboxes refresh to show the newly granted scopes as disabled.

---

### Step B-4: View Agent Data (Dashboard)

**Panel:** Agent Dashboard (right column)

#### My Agents list

The **My Agents** section shows all agent addresses owned by the connected wallet as clickable pills. Click **Refresh** to re-query the chain if you registered a new agent in another session.

Click any pill to automatically fetch and display that agent's data.

#### Manual lookup

Type any agent address in the input field and click **Fetch** to view permissions for an agent you do not own (read-only view, no deregister button shown).

#### Agent details displayed

| Field | Source |
|---|---|
| Owner address | `agentOwner(agent)` |
| Deposit | `agentDeposit(agent)` formatted as AVAX |
| Domain → Scopes table | `getDomainsForAgent(agent)` then `getScopesForDomain(agent, domain)` for each |
| Ownership badge | compares `agentOwner` to connected wallet |

---

### Step B-5: Deregister Agent

**Panel:** Agent Dashboard — shown only when the connected wallet is the agent's owner.

1. Click the agent pill (or fetch manually) to load the agent's data.
2. The "You are the owner" badge confirms ownership.
3. Click **Deregister Agent & Reclaim Deposit**.
4. Approve the transaction in your wallet. No AVAX value required.
5. On confirmation: all permissions are cleared on-chain, the 0.01 AVAX deposit is refunded to your wallet, and the agent is removed from the My Agents list automatically.

**What happens on-chain:**

```
For each domain in _agentDomains[agent]:
  For each scope in _scopeList[agent][domain]:
    allowedScopes[agent][domain][scope] = false
  delete _scopeList[agent][domain]

delete _agentDomains[agent]
delete agentOwner[agent]
delete agentDeposit[agent]
delete registeredAt[agent]
_ownerAgents[owner]  ← agent removed via swap-and-pop
```

The deposit refund uses `call{value: refund}` — the check-effects-interactions pattern ensures state is cleared before the ETH transfer.

**Event emitted:** `AgentDeregistered(agent, owner, refund)`

**Error cases:**

| Error | Cause |
|---|---|
| `NotRegistered` | Agent address is not registered |
| `NotAgentOwner` | Connected wallet is not the owner |
| `RefundFailed` | Low-level AVAX transfer reverted (rare) |

---

## Complete Lifecycle Summary

```
Website Operator
  └─ registerDomain("bookme.com")
       └─ domain is now opt-in verified

Human Owner
  ├─ 1. Connect Wallet
  ├─ 2. registerAgent(0xAGENT) + 0.01 AVAX
  │       └─ agent linked to owner's wallet
  ├─ 3. Grant Permission
  │       ├─ Select agent from dropdown
  │       ├─ Type domain → Check Domain → isDomainRegistered("bookme.com") == true
  │       ├─ Select scopes: [READ, CART]
  │       └─ batchGrantPermissions(0xAGENT, "bookme.com", ["READ","CART"])
  ├─ 4. Dashboard → click agent pill → Fetch
  │       └─ Domain: bookme.com | Scopes: READ  CART
  └─ 5. Deregister Agent & Reclaim Deposit
           └─ all permissions cleared, 0.01 AVAX returned
```

---

## On-chain Limits

| Limit | Value |
|---|---|
| Maximum domains per agent | 50 |
| Maximum scopes per (agent, domain) | 20 |
| Registration deposit | 0.01 AVAX (refundable) |
| Domain registration cost | gas only (no deposit) |

---

## Network

| Parameter | Value |
|---|---|
| Network | Avalanche Fuji Testnet |
| Chain ID | 43113 |
| RPC | `https://api.avax-test.network/ext/bc/C/rpc` |
| Explorer | `https://testnet.snowtrace.io` |
| Faucet | `https://faucet.avax.network` (select Fuji, request AVAX) |
