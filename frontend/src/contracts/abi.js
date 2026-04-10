// SLA Contract ABI for frontend interaction

export const SLA_CONTRACT_ABI = [
  {
    "type": "constructor",
    "inputs": [
      {"name": "_client", "type": "address"},
      {"name": "_provider", "type": "address"},
      {"name": "_metric", "type": "string"},
      {"name": "_threshold", "type": "uint256"},
      {"name": "_duration", "type": "uint256"},
      {"name": "_clientPayment", "type": "uint256"},
      {"name": "_providerStake", "type": "uint256"}
    ]
  },
  {
    "name": "client",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "address"}]
  },
  {
    "name": "provider",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "address"}]
  },
  {
    "name": "status",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "uint8"}]
  },
  {
    "name": "metric",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "string"}]
  },
  {
    "name": "threshold",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "uint256"}]
  },
  {
    "name": "clientPayment",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "uint256"}]
  },
  {
    "name": "providerStake",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"type": "uint256"}]
  },
  {
    "name": "depositClientFunds",
    "type": "function",
    "stateMutability": "payable",
    "inputs": []
  },
  {
    "name": "depositProviderStake",
    "type": "function",
    "stateMutability": "payable",
    "inputs": []
  },
  {
    "name": "acceptSLA",
    "type": "function",
    "stateMutability": "nonpayable",
    "inputs": []
  },
  {
    "name": "declineSLA",
    "type": "function",
    "stateMutability": "nonpayable",
    "inputs": []
  },
  {
    "name": "updateMetric",
    "type": "function",
    "stateMutability": "nonpayable",
    "inputs": [{"name": "_value", "type": "uint256"}]
  },
  {
    "type": "event",
    "name": "SLACreated",
    "inputs": [
      {"name": "client", "indexed": true, "type": "address"},
      {"name": "provider", "indexed": true, "type": "address"},
      {"name": "metric", "type": "string"},
      {"name": "threshold", "type": "uint256"}
    ]
  },
  {
    "type": "event",
    "name": "ProviderAccepted",
    "inputs": [
      {"name": "provider", "indexed": true, "type": "address"},
      {"name": "stake", "type": "uint256"}
    ]
  },
  {
    "type": "event",
    "name": "ProviderDeclined",
    "inputs": [
      {"name": "provider", "indexed": true, "type": "address"}
    ]
  },
  {
    "type": "event",
    "name": "MetricUpdated",
    "inputs": [
      {"name": "value", "type": "uint256"},
      {"name": "timestamp", "type": "uint256"}
    ]
  },
  {
    "type": "event",
    "name": "FundsDistributed",
    "inputs": [
      {"name": "recipient", "indexed": true, "type": "address"},
      {"name": "amount", "type": "uint256"},
      {"name": "reason", "type": "string"}
    ]
  }
];

export const SLA_FACTORY_ABI = [
  {
    "name": "createSLA",
    "type": "function",
    "stateMutability": "nonpayable",
    "inputs": [
      {"name": "_provider", "type": "address"},
      {"name": "_metric", "type": "string"},
      {"name": "_threshold", "type": "uint256"},
      {"name": "_duration", "type": "uint256"},
      {"name": "_clientPayment", "type": "uint256"},
      {"name": "_providerStake", "type": "uint256"}
    ],
    "outputs": [{"name": "", "type": "address"}]
  },
  {
    "name": "getSLACount",
    "type": "function",
    "stateMutability": "view",
    "outputs": [{"name": "", "type": "uint256"}]
  },
  {
    "name": "getSLAByIndex",
    "type": "function",
    "stateMutability": "view",
    "inputs": [{"name": "_index", "type": "uint256"}],
    "outputs": [{"name": "", "type": "address"}]
  },
  {
    "type": "event",
    "name": "SLADeployed",
    "inputs": [
      {"name": "slaAddress", "indexed": true, "type": "address"},
      {"name": "client", "indexed": true, "type": "address"},
      {"name": "provider", "indexed": true, "type": "address"}
    ]
  },
  {
    "name": "getUserSLAs",
    "type": "function",
    "stateMutability": "view",
    "inputs": [{"name": "_user", "type": "address"}],
    "outputs": [{"name": "", "type": "address[]"}]
  }
];
