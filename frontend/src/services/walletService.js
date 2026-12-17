import { ethers } from "ethers";

const TARGET_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 1337);
const CHAIN_NAME = import.meta.env.VITE_CHAIN_NAME || "Local Ganache";
const CHAIN_RPC_URL = import.meta.env.VITE_RPC_URL || "http://127.0.0.1:7545";
const BLOCK_EXPLORER_URL = import.meta.env.VITE_BLOCK_EXPLORER_URL || "";

/**
 * Local development chains (Hardhat/Ganache) do not support ENS. Ethers v6
 * tries to resolve ENS names on unknown networks, so we disable it explicitly.
 */
const disableEnsOnLocalNetworks = (provider, network) => {
  const isLocal = network.chainId === 31337n || network.chainId === 1337n;
  if (!isLocal) {
    return;
  }

  try {
    Object.defineProperty(provider, "_network", {
      value: { ...network, ensAddress: null },
      writable: true,
    });
    provider.resolveName = async (name) => name;
  } catch {
    // Best effort only; the provider still works without this override.
  }
};

class WalletService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.account = null;
    this.chainId = null;
  }

  isWalletAvailable() {
    return typeof window !== "undefined" && window.ethereum !== undefined;
  }

  async initializeProvider() {
    if (!this.isWalletAvailable()) {
      throw new Error("MetaMask or another Web3 wallet is required. Please install it to continue.");
    }

    this.provider = new ethers.BrowserProvider(window.ethereum);
    const network = await this.provider.getNetwork();
    disableEnsOnLocalNetworks(this.provider, network);
    this.chainId = Number(network.chainId);
    return this.provider;
  }

  /**
   * Ensures the wallet is connected to the network configured via VITE_CHAIN_ID.
   * Prompts MetaMask to switch networks, or to add the network if it is unknown.
   */
  async ensureNetwork() {
    if (!this.isWalletAvailable()) {
      throw new Error("MetaMask is not installed");
    }

    const currentChainId = Number(await window.ethereum.request({ method: "eth_chainId" }));
    if (currentChainId === TARGET_CHAIN_ID) {
      return;
    }

    const hexChainId = `0x${TARGET_CHAIN_ID.toString(16)}`;

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hexChainId }],
      });
    } catch (error) {
      if (error.code !== 4902) {
        throw new Error(
          `Please switch your wallet to ${CHAIN_NAME} (chain id ${TARGET_CHAIN_ID}).`,
        );
      }

      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: hexChainId,
            chainName: CHAIN_NAME,
            rpcUrls: [CHAIN_RPC_URL],
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            blockExplorerUrls: BLOCK_EXPLORER_URL ? [BLOCK_EXPLORER_URL] : [],
          },
        ],
      });
    }

    await this.initializeProvider();
  }

  async requestAccount() {
    if (!this.isWalletAvailable()) {
      throw new Error("MetaMask is not installed");
    }

    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    if (!accounts || accounts.length === 0) {
      throw new Error("No accounts found in wallet");
    }

    this.account = accounts[0];
    await this.initializeProvider();
    this.signer = await this.provider.getSigner();

    return { account: this.account, chainId: this.chainId, provider: this.provider };
  }

  async getAccount() {
    if (!this.isWalletAvailable()) {
      return null;
    }

    try {
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      this.account = accounts?.[0] || null;
      return this.account;
    } catch {
      return null;
    }
  }

  async getBalance(account) {
    if (!this.provider) {
      await this.initializeProvider();
    }
    const balance = await this.provider.getBalance(account);
    return ethers.formatEther(balance);
  }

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

  onAccountsChanged(callback) {
    if (!this.isWalletAvailable()) return;
    window.ethereum.on("accountsChanged", (accounts) => {
      this.account = accounts[0] || null;
      callback(this.account);
    });
  }

  onChainChanged(callback) {
    if (!this.isWalletAvailable()) return;
    window.ethereum.on("chainChanged", (chainId) => {
      this.chainId = Number.parseInt(chainId, 16);
      callback(this.chainId);
    });
  }

  disconnect() {
    this.provider = null;
    this.signer = null;
    this.account = null;
    this.chainId = null;
  }

  getChecksumAddress(address) {
    try {
      return ethers.getAddress(address);
    } catch {
      return address;
    }
  }

  isValidAddress(address) {
    return ethers.isAddress(address);
  }
}

const walletService = new WalletService();
export default walletService;
