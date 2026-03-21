import { ethers } from "ethers";

class ContractService {
  constructor() {
    this.provider = null;
    this.signer = null;
  }

  getContractAddress() {
    const address = import.meta.env.VITE_CONTRACT_ADDRESS;

    if (!address) {
      throw new Error("VITE_CONTRACT_ADDRESS is not defined in .env");
    }

    return address;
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

    const abi = [
      "function createSLA(string memory _metric, uint256 _threshold, uint256 _duration, uint256 _clientPayment, uint256 _providerStake) public returns (address)",
      "function getSLAs() public view returns (address[])",
      "event SLACreated(address indexed sla, address indexed client, string metric)",
    ];

    return new ethers.Contract(this.getContractAddress(), abi, this.signer);
  }

  async createSLA(params) {
    try {
      const contract = await this.getSLAFactoryContract();

      const tx = await contract.createSLA(
        params.metric,
        params.threshold,
        params.duration,
        ethers.parseEther(params.clientPayment.toString()),
        ethers.parseEther(params.providerStake.toString()),
      );

      const receipt = await tx.wait();
      return receipt.transactionHash;
    } catch (error) {
      console.error("Failed to create SLA:", error);
      throw error;
    }
  }

  async getSLAList() {
    try {
      const contract = await this.getSLAFactoryContract();
      return await contract.getSLAs();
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
   * Get user's created SLAs
   */
  async getUserSLAs(account) {
    try {
      const contract = await this.getSLAFactoryContract();
      // This would need to be implemented in your smart contract
      // For now, return empty array
      return [];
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
