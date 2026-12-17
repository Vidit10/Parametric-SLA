import { ethers } from "ethers";
import config from "../config/oracle.config.js";
import logger from "./logger.js";
import {
  getProvider,
  getOracleSigner,
  getFactoryContract,
  getSLAContract,
  statusLabel,
} from "./blockchain.js";

/**
 * Thin wrapper around ethers.js used by the oracle process.
 */
class ContractInteraction {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.factory = null;
    this.watchers = new Map();
  }

  async initialize() {
    if (!config.privateKey) {
      throw new Error("ORACLE_PRIVATE_KEY is not configured");
    }
    if (!config.slaFactoryAddress || !ethers.isAddress(config.slaFactoryAddress)) {
      throw new Error("SLA_FACTORY_ADDRESS is not configured or invalid");
    }

    this.provider = getProvider();
    this.signer = getOracleSigner();
    this.factory = getFactoryContract(this.signer);

    const network = await this.provider.getNetwork();
    logger.info(`Connected to ${network.name} (chain id ${network.chainId})`);
    logger.info(`Oracle signer: ${this.signer.address}`);
    logger.info(`SLAFactory: ${config.slaFactoryAddress}`);
  }

  async getBalance() {
    const balance = await this.provider.getBalance(this.signer.address);
    return ethers.formatEther(balance);
  }

  async getContractBalance(slaAddress) {
    const contract = getSLAContract(slaAddress, this.provider);
    const balance = await contract.getBalance();
    return ethers.formatEther(balance);
  }

  async getAllSLAs() {
    if (!this.factory) {
      this.factory = getFactoryContract(this.signer);
    }
    return this.factory.getDeployedSLAs();
  }

  async getSLADetails(slaAddress) {
    try {
      const contract = getSLAContract(slaAddress, this.provider);
      const [details, startTime, duration, clientPayment, providerStake] = await Promise.all([
        contract.getSLADetails(),
        contract.startTime(),
        contract.duration(),
        contract.clientPayment(),
        contract.providerStake(),
      ]);

      return {
        client: details[0],
        provider: details[1],
        metric: details[2],
        threshold: Number(details[3]),
        currentValue: Number(details[4]),
        status: Number(details[5]),
        statusLabel: statusLabel(details[5]),
        startTime: Number(startTime),
        duration: Number(duration),
        clientPayment: ethers.formatEther(clientPayment),
        providerStake: ethers.formatEther(providerStake),
      };
    } catch (error) {
      logger.error(`Failed to read SLA ${slaAddress}: ${error.message}`);
      return null;
    }
  }

  async submitMetric(slaAddress, metricValue) {
    const contract = getSLAContract(slaAddress, this.signer);
    const tx = await contract.updateMetric(Math.floor(metricValue));
    const receipt = await tx.wait();
    logger.info(`Metric ${metricValue} submitted to ${slaAddress} (tx ${receipt.hash})`);
    return receipt;
  }

  async checkDeadline(slaAddress) {
    const contract = getSLAContract(slaAddress, this.signer);
    const tx = await contract.checkDeadline();
    const receipt = await tx.wait();
    logger.info(`Deadline settlement executed for ${slaAddress} (tx ${receipt.hash})`);
    return receipt;
  }

  watchSLAEvents(slaAddress, callback) {
    if (this.watchers.has(slaAddress)) {
      return;
    }

    const contract = getSLAContract(slaAddress, this.provider);

    contract.on("MetricUpdated", (value, timestamp) => {
      callback({ type: "MetricUpdated", value: value.toString(), timestamp: timestamp.toString() });
    });
    contract.on("SLABreached", (reason, timestamp) => {
      callback({ type: "SLABreached", reason, timestamp: timestamp.toString() });
    });
    contract.on("SLASucceeded", () => {
      callback({ type: "SLASucceeded" });
    });

    this.watchers.set(slaAddress, contract);
    logger.debug(`Watching events for SLA ${slaAddress}`);
  }

  stopWatchingSLA(slaAddress) {
    const watcher = this.watchers.get(slaAddress);
    if (watcher) {
      watcher.removeAllListeners();
      this.watchers.delete(slaAddress);
    }
  }

  stopAllWatchers() {
    for (const address of Array.from(this.watchers.keys())) {
      this.stopWatchingSLA(address);
    }
  }
}

export default new ContractInteraction();
