import { ethers } from "ethers";
import { SLA_CONTRACT_ABI, SLA_FACTORY_ABI } from "../contracts/abi.js";
import walletService from "./walletService.js";
import { getStatusLabel } from "../utils/helpers.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

class ContractService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.factoryAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
  }

  getAuthToken() {
    try {
      const raw = localStorage.getItem("auth-storage");
      return raw ? JSON.parse(raw)?.state?.token || null : null;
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
      throw new Error("VITE_CONTRACT_ADDRESS is not defined in frontend/.env");
    }
    return this.factoryAddress;
  }

  async initializeProvider() {
    this.provider = await walletService.initializeProvider();
    this.signer = await this.provider.getSigner();
    return true;
  }

  async ensureSigner() {
    if (!this.signer) {
      await this.initializeProvider();
    }
    return this.signer;
  }

  async getSignerAddress() {
    const signer = await this.ensureSigner();
    return signer.getAddress();
  }

  async getSLAFactoryContract() {
    const signer = await this.ensureSigner();
    return new ethers.Contract(this.getContractAddress(), SLA_FACTORY_ABI, signer);
  }

  async getSLAContract(slaAddress) {
    const signer = await this.ensureSigner();
    return new ethers.Contract(slaAddress, SLA_CONTRACT_ABI, signer);
  }

  async verifyContractDeployment() {
    if (!this.provider) {
      await this.initializeProvider();
    }

    const factoryAddress = this.getContractAddress();
    const code = await this.provider.getCode(factoryAddress);
    if (code === "0x") {
      throw new Error(
        `No contract found at ${factoryAddress}. Deploy the contracts and update VITE_CONTRACT_ADDRESS.`,
      );
    }

    const factory = await this.getSLAFactoryContract();
    await factory.getSLACount();
    return true;
  }

  async createSLA(params) {
    const factory = await this.getSLAFactoryContract();
    const clientPaymentWei = ethers.parseEther(String(params.clientPayment));
    const providerStakeWei = ethers.parseEther(String(params.providerStake));

    const tx = await factory.createSLA(
      params.provider,
      params.metric,
      params.threshold,
      params.duration,
      clientPaymentWei,
      providerStakeWei,
    );
    const receipt = await tx.wait();

    let slaAddress = null;
    for (const log of receipt.logs || []) {
      try {
        const parsed = factory.interface.parseLog(log);
        if (parsed?.name === "SLADeployed") {
          slaAddress = parsed.args.slaAddress;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!slaAddress) {
      throw new Error("SLA address could not be extracted from transaction logs");
    }

    const clientAddress = await this.getSignerAddress();

    const createResponse = await fetch(`${API_BASE_URL}/api/sla`, {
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
        transactionHash: receipt.hash,
        createdBlockNumber: receipt.blockNumber,
      }),
    });

    if (!createResponse.ok) {
      const error = await createResponse.json().catch(() => ({}));
      throw new Error(`SLA deployed on-chain but could not be saved: ${error.error || createResponse.status}`);
    }

    await fetch(`${API_BASE_URL}/api/sla/events`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        slaAddress,
        eventType: "SLA_CREATED",
        client: clientAddress,
        provider: params.provider,
      }),
    });

    const clientFundingTxHash = await this.depositClientFunds(slaAddress, params.clientPayment);

    return {
      transactionHash: receipt.hash,
      slaAddress,
      clientFundingTxHash,
    };
  }

  async acceptSLA(slaAddress, stakeEth) {
    const contract = await this.getSLAContract(slaAddress);
    const tx = await contract.acceptSLA({ value: ethers.parseEther(String(stakeEth)) });
    const receipt = await tx.wait();

    const providerAddress = await this.getSignerAddress();
    await fetch(`${API_BASE_URL}/api/sla/events`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ slaAddress, eventType: "PROVIDER_ACCEPTED", provider: providerAddress }),
    });

    return receipt.hash;
  }

  async declineSLA(slaAddress) {
    const contract = await this.getSLAContract(slaAddress);
    const tx = await contract.declineSLA();
    const receipt = await tx.wait();

    const providerAddress = await this.getSignerAddress();
    await fetch(`${API_BASE_URL}/api/sla/events`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ slaAddress, eventType: "PROVIDER_DECLINED", provider: providerAddress }),
    });

    return receipt.hash;
  }

  async depositClientFunds(slaAddress, amountEth) {
    const contract = await this.getSLAContract(slaAddress);
    const tx = await contract.depositClientFunds({
      value: ethers.parseEther(String(amountEth)),
    });
    const receipt = await tx.wait();

    const clientAddress = await this.getSignerAddress();
    await fetch(`${API_BASE_URL}/api/sla/events`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        slaAddress,
        eventType: "CLIENT_FUNDED",
        client: clientAddress,
        amount: String(amountEth),
      }),
    });

    return receipt.hash;
  }

  async depositProviderStake(slaAddress, amountEth) {
    const readiness = await this.getProviderFundingReadiness(slaAddress, amountEth);
    if (!readiness.ok) {
      throw new Error(readiness.reason);
    }

    const contract = await this.getSLAContract(slaAddress);
    const tx = await contract.depositProviderStake({
      value: ethers.parseEther(String(amountEth)),
    });
    const receipt = await tx.wait();

    const providerAddress = await this.getSignerAddress();
    await fetch(`${API_BASE_URL}/api/sla/events`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        slaAddress,
        eventType: "PROVIDER_FUNDED",
        provider: providerAddress,
        amount: String(amountEth),
      }),
    });

    return receipt.hash;
  }

  async getProviderFundingReadiness(slaAddress, expectedAmountEth) {
    try {
      const contract = await this.getSLAContract(slaAddress);
      const [providerAddress, status, requiredStake, providerFunded, signerAddress] = await Promise.all([
        contract.provider(),
        contract.status(),
        contract.providerStake(),
        contract.providerFunded(),
        this.getSignerAddress(),
      ]);

      if (providerAddress.toLowerCase() !== signerAddress.toLowerCase()) {
        return {
          ok: false,
          reason: `Wrong wallet connected. Provider is ${providerAddress}, connected wallet is ${signerAddress}.`,
        };
      }

      const numericStatus = Number(status);
      if (numericStatus !== 0 && numericStatus !== 1) {
        return {
          ok: false,
          reason: `SLA is not awaiting provider funding (status ${getStatusLabel(numericStatus)}).`,
        };
      }

      if (providerFunded) {
        return { ok: false, reason: "Provider stake is already funded on-chain." };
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
      return { ok: false, reason: `Could not validate on-chain readiness: ${error.message}` };
    }
  }

  async getSLADetails(slaAddress) {
    const contract = await this.getSLAContract(slaAddress);
    const [
      client,
      provider,
      status,
      metric,
      threshold,
      clientPayment,
      providerStake,
      currentMetricValue,
      startTime,
      duration,
      clientFunded,
      providerFunded,
      balance,
    ] = await Promise.all([
      contract.client(),
      contract.provider(),
      contract.status(),
      contract.metric(),
      contract.threshold(),
      contract.clientPayment(),
      contract.providerStake(),
      contract.currentMetricValue(),
      contract.startTime(),
      contract.duration(),
      contract.clientFunded(),
      contract.providerFunded(),
      contract.getBalance(),
    ]);

    const statusCode = Number(status);

    return {
      address: slaAddress,
      client,
      provider,
      statusCode,
      status: getStatusLabel(statusCode),
      metric,
      threshold: Number(threshold),
      clientPayment: ethers.formatEther(clientPayment),
      providerStake: ethers.formatEther(providerStake),
      currentMetricValue: Number(currentMetricValue),
      startTime: Number(startTime),
      duration: Number(duration),
      clientFunded,
      providerFunded,
      balance: ethers.formatEther(balance),
    };
  }

  async getSLAList() {
    const factory = await this.getSLAFactoryContract();
    const count = Number(await factory.getSLACount());
    const slas = [];

    for (let i = 0; i < count; i += 1) {
      const slaAddress = await factory.getSLAByIndex(i);
      slas.push(await this.getSLADetails(slaAddress));
    }

    return slas;
  }

  async getUserSLAs(account) {
    const factory = await this.getSLAFactoryContract();
    const addresses = await factory.getUserSLAs(account);
    const slas = [];

    for (const slaAddress of addresses) {
      try {
        slas.push(await this.getSLADetails(slaAddress));
      } catch {
        continue;
      }
    }

    return slas;
  }

  async resolveSLAAddressFromChain(slaRecord) {
    const factory = await this.getSLAFactoryContract();
    const count = Number(await factory.getSLACount());

    const targetClient = (slaRecord.client_address || "").toLowerCase();
    const targetProvider = (slaRecord.provider_address || "").toLowerCase();
    const targetMetric = (slaRecord.metric_name || "").toLowerCase();
    const targetThreshold = Number(slaRecord.threshold || 0);

    for (let i = count - 1; i >= 0; i -= 1) {
      const candidateAddress = await factory.getSLAByIndex(i);
      try {
        const candidate = await this.getSLAContract(candidateAddress);
        const [cClient, cProvider, cMetric, cThreshold] = await Promise.all([
          candidate.client(),
          candidate.provider(),
          candidate.metric(),
          candidate.threshold(),
        ]);

        if (
          cClient.toLowerCase() === targetClient &&
          cProvider.toLowerCase() === targetProvider &&
          cMetric.toLowerCase() === targetMetric &&
          Number(cThreshold) === targetThreshold
        ) {
          return candidateAddress;
        }
      } catch {
        continue;
      }
    }

    throw new Error("Could not resolve SLA address from chain");
  }

  async getNetworkId() {
    if (!this.provider) {
      await this.initializeProvider();
    }
    return (await this.provider.getNetwork()).chainId;
  }

  async getUserBalance(account) {
    if (!this.provider) {
      await this.initializeProvider();
    }
    return ethers.formatEther(await this.provider.getBalance(account));
  }

  async getUserProfile(account) {
    const [balance, slas] = await Promise.all([
      this.getUserBalance(account),
      this.getUserSLAs(account).catch(() => []),
    ]);

    return {
      account: ethers.getAddress(account),
      balance,
      slas,
      timestamp: Date.now(),
    };
  }
}

export default new ContractService();
