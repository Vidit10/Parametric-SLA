import { ethers } from "ethers";
import { SLA_CONTRACT_ABI, SLA_FACTORY_ABI } from "../contracts/abi.js";

class ContractService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.factoryAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
    this.apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
  }

  getAuthToken() {
    try {
      const raw = localStorage.getItem("auth-storage");
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      return parsed?.state?.token || null;
    } catch {
      return null;
    }
  }

  getAuthHeaders() {
    const token = this.getAuthToken();
    const headers = { "Content-Type": "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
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
      
      // Get the network and disable ENS for local networks
      const network = await this.provider.getNetwork();
      if (network.chainId === 31337n || network.name === "unknown" || network.name === "hardhat") {
        // For local networks (Hardhat), disable ENS resolution
        // Create a custom network object without ENS support
        const customNetwork = {
          ...network,
          ensAddress: null,
        };
        // Override the _network property to disable ENS
        Object.defineProperty(this.provider, "_network", {
          value: customNetwork,
          writable: true,
        });
        
        // Also override resolveName to prevent any ENS resolution attempts
        this.provider.resolveName = async (name) => {
          if (name && (name.endsWith(".eth") || name.includes(".reverse"))) {
            return null;
          }
          return name;
        };
      }
      
      this.signer = await this.provider.getSigner();
      
      // Ensure signer's provider also has ENS disabled
      if (this.signer.provider && this.signer.provider !== this.provider) {
        if (network.chainId === 31337n || network.name === "unknown" || network.name === "hardhat") {
          Object.defineProperty(this.signer.provider, "_network", {
            value: { ...network, ensAddress: null },
            writable: true,
          });
          this.signer.provider.resolveName = this.provider.resolveName;
        }
      }
      
      return true;
    } catch (error) {
      console.error("Failed to initialize provider:", error);
      throw error;
    }
  }

  /**
   * Disable ENS resolution for a contract to avoid issues on Hardhat network
   * This prevents ethers.js from calling getEnsAddress on unsupported networks
   */
  disableENSForContract(contract) {
    try {
      // Method 1: Disable at contract's runner provider level
      if (contract.runner && contract.runner.provider) {
        const network = contract.runner.provider._network;
        if (network) {
          const safeNetwork = { ...network, ensAddress: null };
          Object.defineProperty(contract.runner.provider, "_network", {
            value: safeNetwork,
            writable: true,
          });
        }
      }
      
      // Method 2: Disable ENS resolution method if it exists
      if (contract.runner?.provider?.resolveName) {
        contract.runner.provider.resolveName = async (name) => {
          throw new Error(`ENS resolution not supported on this network: ${name}`);
        };
      }
    } catch (e) {
      console.debug("Note: Could not fully disable ENS resolution", e.message);
    }
    return contract;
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

    const contract = new ethers.Contract(
      this.getContractAddress(),
      SLA_FACTORY_ABI,
      this.signer
    );
    return this.disableENSForContract(contract);
  }

  async resolveSLAAddressFromChain(slaRecord) {
    if (!slaRecord) {
      throw new Error("SLA record is required for address resolution");
    }

    const factory = await this.getSLAFactoryContract();
    const count = Number(await factory.getSLACount());

    const targetClient = (slaRecord.client_address || "").toLowerCase();
    const targetProvider = (slaRecord.provider_address || "").toLowerCase();
    const targetMetric = (slaRecord.metric_name || "").toLowerCase();
    const targetThreshold = Number(slaRecord.threshold || 0);

    for (let i = count - 1; i >= 0; i -= 1) {
      const candidateAddress = await factory.getSLAByIndex(i);
      if (!ethers.isAddress(candidateAddress)) {
        continue;
      }

      try {
        const candidate = await this.getSLAContract(candidateAddress);
        const [cClient, cProvider, , cMetric, cThreshold] = await Promise.all([
          candidate.client(),
          candidate.provider(),
          candidate.status(),
          candidate.metric(),
          candidate.threshold(),
        ]);

        if (
          (cClient || "").toLowerCase() === targetClient &&
          (cProvider || "").toLowerCase() === targetProvider &&
          (cMetric || "").toLowerCase() === targetMetric &&
          Number(cThreshold || 0) === targetThreshold
        ) {
          return candidateAddress;
        }
      } catch {
        continue;
      }
    }

    throw new Error("Could not resolve SLA address from chain");
  }

  /**
   * Get a specific SLA contract instance
   */
  async getSLAContract(slaAddress) {
    if (!this.signer) {
      await this.initializeProvider();
    }

    const contract = new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, this.signer);
    this.disableENSForContract(contract);
    
    // Double-check: ensure the signer's provider also has ENS disabled
    if (this.signer.provider && this.signer.provider.resolveName) {
      this.signer.provider.resolveName = async (name) => {
        if (name && (name.endsWith(".eth") || name.includes(".reverse"))) {
          return null;
        }
        return name;
      };
    }
    
    return contract;
  }

  /**
   * Verify the factory contract is deployed and callable
   */
  async verifyContractDeployment() {
    try {
      console.log("🔍 Verifying contract deployment...");
      
      // Initialize provider if not already done
      if (!this.provider) {
        console.log("📡 Provider not initialized, initializing now...");
        await this.initializeProvider();
      }
      
      const factoryAddress = this.getContractAddress();
      
      console.log("📍 Factory address from .env:", factoryAddress);
      
      // Check if contract address has code
      const code = await this.provider.getCode(factoryAddress);
      console.log("📦 Contract bytecode length:", code.length);
      
      if (code === "0x") {
        console.error("❌ CRITICAL: No contract found at address:", factoryAddress);
        console.error("This address likely exists from a previous Hardhat run.");
        console.error("\n🔧 SOLUTION:");
        console.error("1. Stop Hardhat (Ctrl+C in contracts terminal)");
        console.error("2. Delete contracts/.artifacts-backup/ if it exists");
        console.error("3. Restart Hardhat: npm run dev:contracts");
        console.error("4. Deploy contracts: cd contracts && npx hardhat run scripts/deploy.js --network localhost");
        console.error("5. Copy the new contract address from deployment output");
        console.error("6. Update VITE_CONTRACT_ADDRESS in frontend/.env");
        console.error("7. Reload the frontend page (F5)");
        throw new Error(
          `Contract not found at ${factoryAddress}. See console for setup instructions.`
        );
      }
      
      // Try to call a read-only method
      const contract = await this.getSLAFactoryContract();
      const count = await contract.getSLACount();
      console.log("✅ Contract is callable. Current SLA count:", count.toString());
      
      // Get network info
      const network = await this.provider.getNetwork();
      console.log("🌐 Connected network:", {
        name: network.name,
        chainId: network.chainId.toString(),
      });
      
      // Get signer address
      const signerAddress = await this.getSignerAddress();
      console.log("👤 Signer address:", signerAddress);
      
      // Get balance
      const balance = await this.provider.getBalance(signerAddress);
      console.log("💰 Signer balance:", ethers.formatEther(balance), "ETH");
      
      return true;
    } catch (error) {
      console.error("❌ Contract verification failed:", error.message);
      if (error.message.includes("Contract not found")) {
        throw error;
      }
      throw new Error(`Failed to verify contract: ${error.message}`);
    }
  }

  async createSLA(params) {
    try {
      const contract = await this.getSLAFactoryContract();

      console.log("📝 Creating SLA with params:", {
        provider: params.provider,
        metric: params.metric,
        threshold: params.threshold,
        duration: params.duration,
        clientPayment: params.clientPayment,
        providerStake: params.providerStake,
      });

      // Call the smart contract first
      const tx = await contract.createSLA(
        params.provider,
        params.metric,
        params.threshold,
        params.duration,
        ethers.parseEther(params.clientPayment.toString()),
        ethers.parseEther(params.providerStake.toString()),
      );

      console.log("⏳ Transaction sent:", tx.hash);
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed:", receipt.transactionHash);
      console.log("📊 Block number:", receipt.blockNumber);

      // Extract SLA address from transaction receipt
      let slaAddress = null;
      
      if (!receipt || !receipt.logs) {
        throw new Error("Transaction receipt missing or has no logs");
      }

      console.log(`📊 Receipt has ${receipt.logs.length} logs`);

      // Try to find SLADeployed event in logs
      for (let i = 0; i < receipt.logs.length; i++) {
        const log = receipt.logs[i];
        console.log(`\n  Log ${i}:`);
        console.log(`    Address: ${log.address}`);
        console.log(`    Topics: ${log.topics.length}`);
        
        try {
          const parsed = contract.interface.parseLog(log);
          if (parsed) {
            console.log(`    Event: ${parsed.name}`);
            console.log(`    Args count: ${parsed.args?.length || 0}`);
            
            if (parsed.name === "SLADeployed") {
              // SLADeployed(address indexed slaAddress, address indexed client, address indexed provider)
              slaAddress = parsed.args[0];
              console.log(`    ✅ Found SLADeployed at args[0]: ${slaAddress}`);
              break;
            }
          }
        } catch (err) {
          console.log(`    Could not parse with factory ABI`);
          continue;
        }
      }

      if (!slaAddress) {
        console.error("❌ SLADeployed event not found - trying alternative extraction methods");
        
        // Fallback: Try to get return value from transaction
        try {
          if (receipt.status === 1) {
            console.log("✅ Transaction was successful, but event not found");
            console.log("   Attempting to decode return value...");
            
            // Try calling the contract method to see return value
            const returnValue = await contract.createSLA.staticCall(
              params.provider,
              params.metric,
              params.threshold,
              params.duration,
              ethers.parseEther(params.clientPayment.toString()),
              ethers.parseEther(params.providerStake.toString()),
            );
            
            if (returnValue && ethers.isAddress(returnValue)) {
              slaAddress = returnValue;
              console.log("✅ Got SLA address from return value:", slaAddress);
            }
          } else {
            throw new Error("Transaction failed with status: " + receipt.status);
          }
        } catch (fallbackErr) {
          console.error("Fallback extraction also failed:", fallbackErr.message);
        }
      }

      if (!slaAddress) {
        console.error("❌ CRITICAL: Could not extract SLA address by any method");
        console.error("   Receipt logs:", receipt.logs.length);
        throw new Error("SLA address could not be extracted from transaction logs - deployment may have failed");
      }

      console.log("🎉 SLA deployed at:", slaAddress);

      // Persist to backend JSON DB
      console.log("📤 Persisting to backend...");
      const clientAddress = await this.getSignerAddress();
      
      const createResponse = await fetch(`${this.apiBaseUrl}/api/sla`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          client: clientAddress,
          provider: params.provider,
          metric: params.metric,
          threshold: params.threshold,
          duration: params.duration,
          clientPayment: params.clientPayment,
          providerStake: params.providerStake,
          status: "CREATED",
          transactionHash: receipt.transactionHash,
          createdBlockNumber: receipt.blockNumber,
        }),
      });

      if (!createResponse.ok) {
        const error = await createResponse.json();
        console.error("❌ Backend create failed:", error);
        throw new Error(`Backend create failed: ${error.error}`);
      }
      
      const createData = await createResponse.json();
      console.log("✅ Backend create response:", createData);

      const eventResponse = await fetch(`${this.apiBaseUrl}/api/sla/events`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          eventType: "SLA_CREATED",
          client: clientAddress,
          provider: params.provider,
        }),
      });

      if (!eventResponse.ok) {
        console.error("⚠️ Event logging failed but continuing");
      } else {
        console.log("✅ Event logged successfully");
      }

      console.log("💸 Auto-funding client escrow...");
      let clientFundingTxHash = null;
      try {
        clientFundingTxHash = await this.depositClientFunds(
          slaAddress,
          params.clientPayment,
        );
        console.log("✅ Client escrow funded:", clientFundingTxHash);
      } catch (fundingError) {
        console.error("❌ Client escrow auto-funding failed:", fundingError);
        throw new Error(
          `SLA created at ${slaAddress}, but client funding failed: ${fundingError.message}. Please fund client payment manually.`,
        );
      }
      
      console.log("🎯 SLA creation complete!");
      return {
        transactionHash: receipt.transactionHash,
        slaAddress: slaAddress,
        clientFundingTxHash,
      };
    } catch (error) {
      console.error("Failed to create SLA:", error);
      throw error;
    }
  }

  /**
   * Get signer address safely without triggering ENS resolution
   */
  async getSignerAddress() {
    if (!this.signer) {
      await this.initializeProvider();
    }
    
    try {
      // Direct call to getAddress() which should return a Promise<string>
      const address = await this.signer.getAddress();
      return address;
    } catch (error) {
      console.error("Error getting signer address:", error);
      throw error;
    }
  }

  /**
   * Accept an SLA offer as provider
   */
  async acceptSLA(slaAddress) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      console.log("📝 Accepting SLA at:", slaAddress);
      
      const tx = await contract.acceptSLA();
      console.log("⏳ Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed");
      
      // Record in backend
      const providerAddress = await this.getSignerAddress();
      await fetch(`${this.apiBaseUrl}/api/sla/events`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          eventType: "PROVIDER_ACCEPTED",
          provider: providerAddress,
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
      console.log("📝 Declining SLA at:", slaAddress);
      
      const tx = await contract.declineSLA();
      console.log("⏳ Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed");

      // Record in backend
      const providerAddress = await this.getSignerAddress();
      await fetch(`${this.apiBaseUrl}/api/sla/events`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          eventType: "PROVIDER_DECLINED",
          provider: providerAddress,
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
      console.log("📝 Depositing client funds:", amount, "ETH for SLA:", slaAddress);
      
      const tx = await contract.depositClientFunds({
        value: ethers.parseEther(amount.toString()),
      });
      console.log("⏳ Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed");

      // Record in backend
      const clientAddress = await this.getSignerAddress();
      await fetch(`${this.apiBaseUrl}/api/sla/events`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          eventType: "CLIENT_FUNDED",
          client: clientAddress,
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
   * Deposit provider stake for an SLA
   */
  async depositProviderStake(slaAddress, amount) {
    try {
      const readiness = await this.getProviderFundingReadiness(slaAddress, amount);
      if (!readiness.ok) {
        throw new Error(readiness.reason);
      }

      const contract = await this.getSLAContract(slaAddress);
      console.log("📝 Depositing provider stake:", amount, "ETH for SLA:", slaAddress);
      
      const tx = await contract.depositProviderStake({
        value: ethers.parseEther(amount.toString()),
      });
      console.log("⏳ Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed");

      // Record in backend
      const providerAddress = await this.getSignerAddress();
      await fetch(`${this.apiBaseUrl}/api/sla/events`, {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          slaAddress,
          eventType: "PROVIDER_FUNDED",
          provider: providerAddress,
          amount: amount.toString(),
          timestamp: new Date().toISOString(),
        }),
      });

      return receipt.transactionHash;
    } catch (error) {
      console.error("Failed to deposit provider stake:", error);
      throw error;
    }
  }

  async getProviderFundingReadiness(slaAddress, expectedAmountEth) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      const [providerAddress, status, requiredStake, providerFunded, signerAddress] = await Promise.all([
        contract.provider(),
        contract.status(),
        contract.providerStake(),
        contract.providerFunded?.() ?? Promise.resolve(false),
        this.getSignerAddress(),
      ]);

      if (providerAddress.toLowerCase() !== signerAddress.toLowerCase()) {
        return {
          ok: false,
          reason: `Wrong wallet connected. Provider is ${providerAddress}, connected is ${signerAddress}.`,
        };
      }

      const numericStatus = Number(status);
      if (numericStatus !== 0) {
        return {
          ok: false,
          reason: `SLA is not in CREATED state on-chain (status=${numericStatus}). Refresh list and retry.`,
        };
      }

      if (providerFunded) {
        return {
          ok: false,
          reason: "Provider stake is already funded on-chain.",
        };
      }

      const expectedStake = ethers.parseEther(String(expectedAmountEth));
      if (requiredStake !== expectedStake) {
        return {
          ok: false,
          reason: `Stake mismatch. Contract requires ${ethers.formatEther(requiredStake)} ETH, UI has ${expectedAmountEth} ETH.`,
        };
      }

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        reason: `Could not validate on-chain readiness: ${error.message}`,
      };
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
