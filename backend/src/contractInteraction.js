import { ethers } from "ethers";
import config from "../config/oracle.config.js";
import logger from "./logger.js";

class ContractInteraction {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.slaFactory = null;
    this.activeWatchers = new Map();
  }

  /**
   * Initialize connection to blockchain
   */
  async initialize() {
    try {
      logger.info("Initializing blockchain connection...");

      this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
      this.signer = new ethers.Wallet(config.privateKey, this.provider);

      logger.info(`Oracle signer address: ${this.signer.address}`);

      // Get SLAFactory contract
      await this.getSLAFactoryContract();

      logger.info("Blockchain connection initialized successfully");
    } catch (error) {
      logger.error(`Failed to initialize blockchain: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get SLAFactory contract instance
   */
  async getSLAFactoryContract() {
    if (this.slaFactory) return this.slaFactory;

    try {
      const abi = [
        "function getDeployedSLAs() public view returns (address[])",
        "function getSLACount() public view returns (uint256)",
        "event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider)",
      ];

      this.slaFactory = new ethers.Contract(
        config.slaFactoryAddress,
        abi,
        this.signer,
      );

      logger.info(`SLAFactory connected: ${config.slaFactoryAddress}`);
      return this.slaFactory;
    } catch (error) {
      logger.error(`Failed to get SLAFactory contract: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get SLA contract instance
   */
  getSLAContract(slaAddress) {
    const abi = [
      "function updateMetric(uint256 _value) public",
      "function checkDeadline() public",
      "function getSLADetails() public view returns (address, address, string, uint256, uint256, uint256)",
      "function getBalance() public view returns (uint256)",
      "event MetricUpdated(uint256 value)",
      "event SLABreached(string reason)",
      "event SLASucceeded()",
    ];

    return new ethers.Contract(slaAddress, abi, this.signer);
  }

  /**
   * Submit metric to SLA contract
   */
  async submitMetric(slaAddress, metricValue) {
    try {
      logger.info(`Submitting metric ${metricValue} to SLA ${slaAddress}`);

      const slaContract = this.getSLAContract(slaAddress);
      const tx = await slaContract.updateMetric(Math.floor(metricValue));

      const receipt = await tx.wait();

      logger.info(`Metric submitted successfully. Tx: ${receipt.hash}`);
      return receipt;
    } catch (error) {
      logger.error(`Failed to submit metric: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all active SLA contracts
   */
  async getActiveSLAs() {
    try {
      if (!this.slaFactory) {
        await this.getSLAFactoryContract();
      }

      const slaAddresses = await this.slaFactory.getDeployedSLAs();
      logger.info(`Found ${slaAddresses.length} SLA contracts`);

      return slaAddresses;
    } catch (error) {
      logger.error(`Failed to get active SLAs: ${error.message}`);
      return [];
    }
  }

  /**
   * Get SLA details
   */
  async getSLADetails(slaAddress) {
    try {
      const contract = this.getSLAContract(slaAddress);
      const details = await contract.getSLADetails();

      return {
        client: details[0],
        provider: details[1],
        metric: details[2],
        threshold: details[3],
        currentValue: details[4],
        status: details[5],
      };
    } catch (error) {
      logger.error(`Failed to get SLA details: ${error.message}`);
      return null;
    }
  }

  /**
   * Watch SLA events
   */
  watchSLAEvents(slaAddress, callback) {
    try {
      const contract = this.getSLAContract(slaAddress);

      contract.on("MetricUpdated", (value) => {
        callback({ type: "MetricUpdated", value: value.toString() });
      });

      contract.on("SLABreached", (reason) => {
        callback({ type: "SLABreached", reason });
      });

      contract.on("SLASucceeded", () => {
        callback({ type: "SLASucceeded" });
      });

      this.activeWatchers.set(slaAddress, contract);
      logger.info(`Watching events for SLA ${slaAddress}`);
    } catch (error) {
      logger.error(`Failed to watch events: ${error.message}`);
    }
  }

  /**
   * Stop watching SLA events
   */
  stopWatchingSLA(slaAddress) {
    try {
      const watcher = this.activeWatchers.get(slaAddress);
      if (watcher) {
        watcher.removeAllListeners();
        this.activeWatchers.delete(slaAddress);
        logger.info(`Stopped watching SLA ${slaAddress}`);
      }
    } catch (error) {
      logger.error(`Failed to stop watching: ${error.message}`);
    }
  }

  /**
   * Get signer balance
   */
  async getBalance() {
    try {
      const balance = await this.provider.getBalance(this.signer.address);
      return ethers.formatEther(balance);
    } catch (error) {
      logger.error(`Failed to get balance: ${error.message}`);
      return "0";
    }
  }

  /**
   * Check contract balance
   */
  async getContractBalance(slaAddress) {
    try {
      const contract = this.getSLAContract(slaAddress);
      const balance = await contract.getBalance();
      return ethers.formatEther(balance);
    } catch (error) {
      logger.error(`Failed to get contract balance: ${error.message}`);
      return "0";
    }
  }
}

export default new ContractInteraction();
