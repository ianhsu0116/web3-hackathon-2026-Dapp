export const AGENT_GATEWAY_ABI = [
  // ── Registration ──────────────────────────────────────────────────────
  {
    name: "registerAgent",
    type: "function",
    stateMutability: "payable",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [],
  },
  {
    name: "deregisterAgent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [],
  },

  // ── Permission Management ─────────────────────────────────────────────
  {
    name: "grantPermission",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
      { name: "scope", type: "string" },
    ],
    outputs: [],
  },
  {
    name: "batchGrantPermissions",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
      { name: "scopes", type: "string[]" },
    ],
    outputs: [],
  },
  {
    name: "revokePermission",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
      { name: "scope", type: "string" },
    ],
    outputs: [],
  },
  {
    name: "batchRevokePermissions",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
      { name: "scopes", type: "string[]" },
    ],
    outputs: [],
  },

  // ── View Functions ────────────────────────────────────────────────────
  {
    name: "getDomainsForAgent",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [{ name: "", type: "string[]" }],
  },
  {
    name: "getScopesForDomain",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
    ],
    outputs: [{ name: "", type: "string[]" }],
  },
  {
    name: "hasPermission",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "agent", type: "address" },
      { name: "domain", type: "string" },
      { name: "scope", type: "string" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },

  // ── Public State Variables (auto-generated getters) ──────────────────
  {
    name: "agentOwner",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "agentDeposit",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "registeredAt",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },

  // ── Domain Registry ───────────────────────────────────────────────────────
  {
    name: "registerDomain",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "domain", type: "string" },
      { name: "permissions", type: "string[]" },
    ],
    outputs: [],
  },
  {
    name: "isDomainRegistered",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "domain", type: "string" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "getDomainPermissions",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "domain", type: "string" }],
    outputs: [{ name: "", type: "string[]" }],
  },
  {
    name: "getRegisteredDomains",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string[]" }],
  },
  {
    name: "domainOwner",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "key", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },

  // ── Owner → Agent Enumeration ─────────────────────────────────────────────
  {
    name: "getAgentsForOwner",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "address[]" }],
  },

  // ── Events ────────────────────────────────────────────────────────────
  {
    name: "AgentRegistered",
    type: "event",
    inputs: [
      { name: "agent", type: "address", indexed: true },
      { name: "owner", type: "address", indexed: true },
      { name: "deposit", type: "uint256", indexed: false },
    ],
  },
  {
    name: "AgentDeregistered",
    type: "event",
    inputs: [
      { name: "agent", type: "address", indexed: true },
      { name: "owner", type: "address", indexed: true },
      { name: "refund", type: "uint256", indexed: false },
    ],
  },
  {
    name: "PermissionGranted",
    type: "event",
    inputs: [
      { name: "agent", type: "address", indexed: true },
      { name: "domain", type: "string", indexed: false },
      { name: "scope", type: "string", indexed: false },
    ],
  },
  {
    name: "PermissionRevoked",
    type: "event",
    inputs: [
      { name: "agent", type: "address", indexed: true },
      { name: "domain", type: "string", indexed: false },
      { name: "scope", type: "string", indexed: false },
    ],
  },

  {
    name: "DomainRegistered",
    type: "event",
    inputs: [
      { name: "domain", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: true },
    ],
  },

  // ── Custom Errors ─────────────────────────────────────────────────────
  { name: "ZeroAddress", type: "error", inputs: [] },
  { name: "AlreadyRegistered", type: "error", inputs: [] },
  { name: "NotRegistered", type: "error", inputs: [] },
  { name: "NotAgentOwner", type: "error", inputs: [] },
  { name: "InsufficientDeposit", type: "error", inputs: [] },
  { name: "EmptyScopeArray", type: "error", inputs: [] },
  { name: "RefundFailed", type: "error", inputs: [] },
  { name: "LimitExceeded", type: "error", inputs: [] },
  { name: "DomainAlreadyRegistered", type: "error", inputs: [] },
  { name: "EmptyPermissionsArray", type: "error", inputs: [] },
] as const;
