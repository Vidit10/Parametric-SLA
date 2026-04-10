import { ethers } from "ethers";

class WalletService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.account = null;
    this.chainId = null;
  }

  /**
   * Check if MetaMask/Web3 wallet is available
   */
  isWalletAvailable() {
    return typeof window !== "undefined" && window.ethereum !== undefined;
  }

  /**
   * Initialize Web3 provider with ENS disabled for local networks
   */
  async initializeProvider() {
    if (!this.isWalletAvailable()) {
      throw new Error(
        "MetaMask or another Web3 wallet is required. Please install it to continue.",
      );
    }

    try {
      this.provider = new ethers.BrowserProvider(window.ethereum);
      
      // Disable ENS resolution on local networks (Hardhat doesn't support ENS)
      const network = await this.provider.getNetwork();
      if (network.chainId === 31337n || network.name === "unknown" || network.name === "hardhat") {
        // Override the _network property to disable ENS
        Object.defineProperty(this.provider, "_network", {
          value: { ...network, ensAddress: null },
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
      
      return this.provider;
    } catch (error) {
      console.error("Failed to initialize provider:", error);
      throw error;
    }
  }

  /**
   * Request wallet account access
   */
  async requestAccount() {
    if (!this.isWalletAvailable()) {
      throw new Error("MetaMask is not installed");
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (!accounts || accounts.length === 0) {
        throw new Error("No accounts found in wallet");
      }

      this.account = accounts[0];
      await this.initializeProvider();
      this.signer = await this.provider.getSigner();
      this.chainId = (await this.provider.getNetwork()).chainId;

      return {
        account: this.account,
        chainId: this.chainId,
        provider: this.provider,
      };
    } catch (error) {
      console.error("Failed to request account:", error);
      throw error;
    }
  }

  /**
   * Get current account without requesting access
   */
  async getAccount() {
    if (!this.isWalletAvailable()) {
      return null;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });

      if (accounts && accounts.length > 0) {
        this.account = accounts[0];
        return this.account;
      }
      return null;
    } catch (error) {
      console.error("Failed to get account:", error);
      return null;
    }
  }

  /**
   * Get account balance in ETH
   */
  async getBalance(account) {
    if (!this.provider) {
      await this.initializeProvider();
    }

    try {
      const balance = await this.provider.getBalance(account);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error("Failed to get balance:", error);
      throw error;
    }
  }

  /**
   * Get signer instance
   */
  async getSigner() {
    if (!this.signer) {
      await this.requestAccount();
    }
    return this.signer;
  }

  async signMessage(message) {
    const signer = await this.getSigner();
    return signer.signMessage(message);
  }

  /**
   * Listen to account changes
   */
  onAccountsChanged(callback) {
    if (!this.isWalletAvailable()) {
      return;
    }

    window.ethereum.on("accountsChanged", (accounts) => {
      if (accounts.length > 0) {
        this.account = accounts[0];
        callback(accounts[0]);
      } else {
        this.account = null;
        callback(null);
      }
    });
  }

  /**
   * Listen to chain/network changes
   */
  onChainChanged(callback) {
    if (!this.isWalletAvailable()) {
      return;
    }

    window.ethereum.on("chainChanged", (chainId) => {
      this.chainId = parseInt(chainId, 16);
      callback(this.chainId);
      // Reload page on network change
      window.location.reload();
    });
  }

  /**
   * Disconnect wallet
   */
  disconnect() {
    this.provider = null;
    this.signer = null;
    this.account = null;
    this.chainId = null;
  }

  /**
   * Get checksummed address (standard format)
   */
  getChecksumAddress(address) {
    try {
      return ethers.getAddress(address);
    } catch {
      return address;
    }
  }

  /**
   * Verify if address is valid
   */
  isValidAddress(address) {
    try {
      ethers.getAddress(address);
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
const walletService = new WalletService();
export default walletService;
