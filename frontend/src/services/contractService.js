import { ethers } from "ethers";
import { SLA_CONTRACT_ABI, SLA_FACTORY_ABI } from "../contracts/abi.js";

class ContractService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.factoryAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
  }

  getContractAddress() {
    if (!this.factoryAddress) {
      throw new Error("VITE_CONTRACT_ADDRESS is not defined in .env");
    }
    return this.factoryAddress;
  }

  async initializeProvider() {
    if (!window.ethereum) {
      throw new Error("Please install MetaMask or another Web3 wallet");
    }

    try {
      this.provider = new ethers.BrowserProvider(window.ethereum);
      this.signer = await this.provider.getSigner();
      return true;
    } catch (error) {
      console.error("Failed to initialize provider:", error);
      throw error;
    }
  }

  async requestAccount() {
    if (!window.ethereum) {
      throw new Error("MetaMask is not installed");
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      return accounts[0];
    } catch (error) {
      console.error("Failed to request account:", error);
      throw error;
    }
  }

  async getSLAFactoryContract() {
    if (!this.signer) {
      await this.initializeProvider();
    }

    return new ethers.Contract(
      this.getContractAddress(),
      SLA_FACTORY_ABI,
      this.signer
    );
  }

  /**
   * Get a specific SLA contract instance
   */
  async getSLAContract(slaAddress) {
    if (!this.signer) {
      await this.initializeProvider();
    }

    return new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, this.signer);
  }

  async createSLA(params) {
    try {
      const contract = await this.getSLAFactoryContract();

      // Call the backend first to record the SLA creation intent
      await fetch("http://localhost:3001/api/sla", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: await this.signer.getAddress(),
          provider: params.provider,
          metric: params.metric,
          threshold: params.threshold,
          duration: params.duration,
          clientPayment: params.clientPayment,
          providerStake: params.providerStake,
          status: "CREATED",
          createdAt: new Date().toISOString(),
        }),
      });

      // Then call the smart contract
      const tx = await contract.createSLA(
        params.provider,
        params.metric,
        params.threshold,
        params.duration,
        ethers.parseEther(params.clientPayment.toString()),
        ethers.parseEther(params.providerStake.toString()),
      );

      const receipt = await tx.wait();
      
      // Extract SLA address from logs
      const slaAddress = receipt.logs[0]?.address || null;
      
      return {
        transactionHash: receipt.transactionHash,
        slaAddress: slaAddress,
      };
    } catch (error) {
      console.error("Failed to create SLA:", error);
      throw error;
    }
  }

  /**
   * Accept an SLA offer as provider
   */
  async acceptSLA(slaAddress) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      const tx = await contract.acceptSLA();
      const receipt = await tx.wait();
      
      // Record in backend
      await fetch("http://localhost:3001/api/sla/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slaAddress,
          eventType: "PROVIDER_ACCEPTED",
          provider: await this.signer.getAddress(),
          timestamp: new Date().toISOString(),
        }),
      });

      return receipt.transactionHash;
    } catch (error) {
      console.error("Failed to accept SLA:", error);
      throw error;
    }
  }

  /**
   * Decline an SLA offer as provider
   */
  async declineSLA(slaAddress) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      const tx = await contract.declineSLA();
      const receipt = await tx.wait();

      // Record in backend
      await fetch("http://localhost:3001/api/sla/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slaAddress,
          eventType: "PROVIDER_DECLINED",
          provider: await this.signer.getAddress(),
          timestamp: new Date().toISOString(),
        }),
      });

      return receipt.transactionHash;
    } catch (error) {
      console.error("Failed to decline SLA:", error);
      throw error;
    }
  }

  /**
   * Deposit client funds for an SLA
   */
  async depositClientFunds(slaAddress, amount) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      const tx = await contract.depositClientFunds({
        value: ethers.parseEther(amount.toString()),
      });
      const receipt = await tx.wait();

      // Record in backend
      await fetch("http://localhost:3001/api/sla/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slaAddress,
          eventType: "CLIENT_FUNDED",
          client: await this.signer.getAddress(),
          amount: amount.toString(),
          timestamp: new Date().toISOString(),
        }),
      });

      return receipt.transactionHash;
    } catch (error) {
      console.error("Failed to deposit client funds:", error);
      throw error;
    }
  }

  /**
   * Get SLA details
   */
  async getSLADetails(slaAddress) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      
      const [client, provider, status, metric, threshold, clientPayment, providerStake] = 
        await Promise.all([
          contract.client(),
          contract.provider(),
          contract.status(),
          contract.metric(),
          contract.threshold(),
          contract.clientPayment(),
          contract.providerStake(),
        ]);

      return {
        address: slaAddress,
        client,
        provider,
        status: status.toString(),
        metric,
        threshold: threshold.toString(),
        clientPayment: ethers.formatEther(clientPayment),
        providerStake: ethers.formatEther(providerStake),
      };
    } catch (error) {
      console.error("Failed to get SLA details:", error);
      throw error;
    }
  }

  async getSLAList() {
    try {
      const contract = await this.getSLAFactoryContract();
      const count = await contract.getSLACount();
      
      const slas = [];
      for (let i = 0; i < count; i++) {
        const slaAddress = await contract.getSLAByIndex(i);
        const details = await this.getSLADetails(slaAddress);
        slas.push(details);
      }
      
      return slas;
    } catch (error) {
      console.error("Failed to get SLA list:", error);
      throw error;
    }
  }

  async listenToEvents(callback) {
    try {
      const contract = await this.getSLAFactoryContract();

      contract.on("SLACreated", (sla, client, metric, event) => {
        callback({
          type: "SLACreated",
          sla,
          client,
          metric,
          event,
        });
      });
    } catch (error) {
      console.error("Failed to set up event listener:", error);
      throw error;
    }
  }

  async getNetworkId() {
    if (!this.provider) {
      await this.initializeProvider();
    }

    const network = await this.provider.getNetwork();
    return network.chainId;
  }

  /**
   * Derive user role based on contract interactions
   * For now: admin (hardcoded), client (anyone with account), provider (anyone)
   */
  async deriveUserRole(account) {
    // Known admin addresses (can be configured)
    const adminAddresses = [
      "0x8ba1f109551bd432803012645ac136ddd64dba72", // Example admin
      process.env.REACT_APP_ADMIN_ADDRESS,
      process.env.VITE_ADMIN_ADDRESS,
    ].filter(Boolean);

    if (
      adminAddresses.some(
        (addr) => addr?.toLowerCase() === account?.toLowerCase(),
      )
    ) {
      return "admin";
    }

    // In production, check contract state to determine if user is client or provider
    // For now: default to client, users can have both roles
    return "client";
  }

  /**
   * Get user's ETH balance
   */
  async getUserBalance(account) {
    try {
      if (!this.provider) {
        await this.initializeProvider();
      }
      const balance = await this.provider.getBalance(account);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error("Failed to get user balance:", error);
      throw error;
    }
  }

  /**
   * Get user's SLAs (as client or provider)
   */
  async getUserSLAs(account) {
    try {
      const contract = await this.getSLAFactoryContract();
      const slaAddresses = await contract.getUserSLAs(account);
      
      const slas = [];
      for (const slaAddress of slaAddresses) {
        try {
          const details = await this.getSLADetails(slaAddress);
          slas.push(details);
        } catch (error) {
          console.error(`Failed to get details for SLA ${slaAddress}:`, error);
        }
      }
      return slas;
    } catch (error) {
      console.error("Failed to get user SLAs:", error);
      return [];
    }
  }

  /**
   * Get user's staked SLAs (as provider)
   */
  async getUserStakes(account) {
    try {
      // This would need to be implemented in your smart contract
      return [];
    } catch (error) {
      console.error("Failed to get user stakes:", error);
      return [];
    }
  }

  /**
   * Get user profile data from chain
   */
  async getUserProfile(account) {
    try {
      const [balance, slas, stakes, role] = await Promise.all([
        this.getUserBalance(account),
        this.getUserSLAs(account),
        this.getUserStakes(account),
        this.deriveUserRole(account),
      ]);

      return {
        account: ethers.getAddress(account),
        balance,
        slas,
        stakes,
        role,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error("Failed to get user profile:", error);
      throw error;
    }
  }
}

export default new ContractService();
