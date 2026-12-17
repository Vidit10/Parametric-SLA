import { ethers } from "ethers";
import config from "../config/oracle.config.js";

export const SLA_FACTORY_ABI = [
  "function createSLA(address _provider, string _metric, uint256 _threshold, uint256 _duration, uint256 _clientPayment, uint256 _providerStake) returns (address)",
  "function getDeployedSLAs() view returns (address[])",
  "function getSLACount() view returns (uint256)",
  "function getSLAByIndex(uint256 _index) view returns (address)",
  "function getUserSLAs(address _user) view returns (address[])",
  "function owner() view returns (address)",
  "event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider)",
];

export const SLA_CONTRACT_ABI = [
  "function client() view returns (address)",
  "function provider() view returns (address)",
  "function arbitrator() view returns (address)",
  "function metric() view returns (string)",
  "function threshold() view returns (uint256)",
  "function startTime() view returns (uint256)",
  "function duration() view returns (uint256)",
  "function clientPayment() view returns (uint256)",
  "function providerStake() view returns (uint256)",
  "function currentMetricValue() view returns (uint256)",
  "function status() view returns (uint8)",
  "function disputeStatus() view returns (uint8)",
  "function clientFunded() view returns (bool)",
  "function providerFunded() view returns (bool)",
  "function breachCount() view returns (uint256)",
  "function totalBreaches() view returns (uint256)",
  "function getBalance() view returns (uint256)",
  "function getSLADetails() view returns (address, address, string, uint256, uint256, uint8)",
  "function getPerformanceMetrics() view returns (uint256, uint256, uint256, uint256)",
  "function updateMetric(uint256 _value)",
  "function checkBreach()",
  "function checkDeadline()",
  "function initiateSLADispute(string _reason)",
  "function resolveDispute(bool _isClientWinner)",
  "function adminSettle(bool _isClientWinner, string _reason)",
  "event MetricUpdated(uint256 value, uint256 timestamp)",
  "event SLABreached(string reason, uint256 timestamp)",
  "event SLASucceeded()",
  "event FundsDistributed(address indexed recipient, uint256 amount, string reason)",
  "event DisputeResolved(address indexed winner, string resolution)",
];

export const SLA_STATUS_LABELS = [
  "CREATED",
  "FUNDED",
  "ACTIVE",
  "BREACHED",
  "SUCCESS",
  "DISPUTED",
  "RESOLVED",
  "DECLINED",
];

let providerInstance = null;

export function getProvider() {
  if (!providerInstance) {
    // Disable the 250 ms RPC response cache: the oracle sends several transactions
    // in sequence and must always read a fresh nonce for each one.
    providerInstance = new ethers.JsonRpcProvider(config.rpcUrl, undefined, {
      cacheTimeout: -1,
    });
  }
  return providerInstance;
}

export function getOracleSigner() {
  if (!config.privateKey) {
    throw new Error("ORACLE_PRIVATE_KEY is not configured");
  }
  return new ethers.Wallet(config.privateKey, getProvider());
}

export function getFactoryContract(runner = getOracleSigner()) {
  if (!config.slaFactoryAddress || !ethers.isAddress(config.slaFactoryAddress)) {
    throw new Error("SLA_FACTORY_ADDRESS is not configured or invalid");
  }
  return new ethers.Contract(config.slaFactoryAddress, SLA_FACTORY_ABI, runner);
}

export function getSLAContract(slaAddress, runner) {
  if (!ethers.isAddress(slaAddress)) {
    throw new Error(`Invalid SLA address: ${slaAddress}`);
  }
  return new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, runner || getOracleSigner());
}

export function statusLabel(statusCode) {
  return SLA_STATUS_LABELS[Number(statusCode)] || "UNKNOWN";
}

export function isTerminalStatus(statusCode) {
  return ["BREACHED", "SUCCESS", "RESOLVED", "DECLINED"].includes(statusLabel(statusCode));
}
